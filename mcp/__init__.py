"""Lightweight MCP server utilities for the multi-agent project.

This package lets you register external API tools that can be invoked
by the orchestrator, regardless of whether the underlying LLM runtime
is Azure OpenAI or Ollama. Tools are plain Python callables that accept
validated JSON payloads and return JSON-safe dictionaries so the agents
can rely on deterministic schemas when composing final responses.
"""

from .server import MCPServer, RegisteredTool, ToolContext, ToolHandler  # noqa: F401
