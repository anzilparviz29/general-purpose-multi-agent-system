from __future__ import annotations

import json
from dataclasses import dataclass
from typing import Any, Callable, Dict, Iterable, List, Optional


ToolHandler = Callable[[Dict[str, Any], "ToolContext"], Dict[str, Any]]


@dataclass(frozen=True)
class ToolContext:
    """Metadata passed to each tool handler."""

    server_name: str
    server_version: str
    tool_name: str


@dataclass
class RegisteredTool:
    """Declarative definition of a tool exposed through the MCP server."""

    name: str
    description: str
    schema: Dict[str, Any]
    handler: ToolHandler

    def validate(self, payload: Dict[str, Any]) -> None:
        """Ultra-light validation that ensures required properties exist."""
        required: Iterable[str] = self.schema.get("required", [])
        missing: List[str] = [key for key in required if key not in payload]
        if missing:
            joined = ", ".join(missing)
            raise ValueError(f"Tool '{self.name}' missing required keys: {joined}")


class MCPServer:
    """Runtime registry for tools that Azure OpenAI or Ollama agents can call."""

    def __init__(self, name: str = "multi-mcp-server", version: str = "0.1.0"):
        self.name = name
        self.version = version
        self._tools: Dict[str, RegisteredTool] = {}

    # -----------------------------
    # Registration
    # -----------------------------

    def register_tool(self, tool: RegisteredTool) -> None:
        if tool.name in self._tools:
            raise ValueError(f"Tool '{tool.name}' already registered.")
        self._tools[tool.name] = tool

    def add_http_tool(
        self,
        *,
        name: str,
        description: str,
        schema: Dict[str, Any],
        request_builder: Callable[[Dict[str, Any]], Dict[str, Any]],
        client: Optional[Callable[[Dict[str, Any]], Dict[str, Any]]] = None,
    ) -> None:
        """Convenience helper for registering simple HTTP-based tools.

        request_builder should return a dictionary with the keys:
          - method: str (GET/POST/...)
          - url: str
          - headers: Optional[Dict[str, str]]
          - params/json: Optional payload depending on method
        client may be overridden for testing; by default urllib is used.
        """

        def default_client(req: Dict[str, Any]) -> Dict[str, Any]:
            import urllib.parse
            import urllib.request

            method = req.get("method", "GET").upper()
            url = req["url"]
            headers = req.get("headers", {})
            params = req.get("params")
            data = req.get("json")
            if params:
                query = urllib.parse.urlencode(params)
                separator = "&" if urllib.parse.urlparse(url).query else "?"
                url = f"{url}{separator}{query}"
            encoded: Optional[bytes] = None
            if data is not None:
                encoded = json.dumps(data).encode("utf-8")
                headers = {"Content-Type": "application/json", **headers}

            request = urllib.request.Request(url=url, method=method, headers=headers, data=encoded)
            with urllib.request.urlopen(request, timeout=req.get("timeout", 10)) as resp:
                media_type = resp.headers.get_content_type()
                body = resp.read()
            text = body.decode("utf-8")
            if media_type == "application/json":
                return json.loads(text)
            return {"status": "ok", "content": text}

        http_client = client or default_client

        def handler(payload: Dict[str, Any], ctx: ToolContext) -> Dict[str, Any]:
            request = request_builder(payload)
            response = http_client(request)
            return {
                "tool": ctx.tool_name,
                "endpoint": request.get("url"),
                "response": response,
            }

        self.register_tool(
            RegisteredTool(
                name=name,
                description=description,
                schema=schema,
                handler=handler,
            )
        )

    # -----------------------------
    # Runtime
    # -----------------------------

    def list_tools(self) -> List[Dict[str, Any]]:
        return [
            {
                "name": tool.name,
                "description": tool.description,
                "schema": tool.schema,
            }
            for tool in self._tools.values()
        ]

    def call_tool(self, tool_name: str, payload: Dict[str, Any]) -> Dict[str, Any]:
        tool = self._tools.get(tool_name)
        if not tool:
            raise ValueError(f"Tool '{tool_name}' is not registered.")
        tool.validate(payload)
        ctx = ToolContext(server_name=self.name, server_version=self.version, tool_name=tool.name)
        return tool.handler(payload, ctx)


# Shared singleton so the orchestrator can import and register tools lazily.
default_server = MCPServer()
