from __future__ import annotations

import os
import base64
from typing import Any, Dict

from .server import MCPServer, default_server, RegisteredTool


def register_openweather(server: MCPServer) -> None:
    """Register OpenWeather current-conditions tool if API key present."""

    api_key = os.getenv("OPENWEATHER_API_KEY", "")
    if not api_key:
        return

    def build_request(payload: Dict[str, Any]) -> Dict[str, Any]:
        city = payload["city"]
        country = payload.get("country")
        units = payload.get("units", "metric")
        query = f"{city},{country}" if country else city
        return {
            "method": "GET",
            "url": "https://api.openweathermap.org/data/2.5/weather",
            "params": {
                "q": query,
                "appid": api_key,
                "units": units,
            },
            "timeout": 8,
        }

    server.add_http_tool(
        name="openweather.current_weather",
        description="Fetch current weather conditions from OpenWeather.",
        schema={
            "type": "object",
            "required": ["city"],
            "properties": {
                "city": {"type": "string", "description": "City name, e.g. 'Paris'."},
                "country": {
                    "type": "string",
                    "description": "Two-letter ISO 3166 code to disambiguate cities.",
                },
                "units": {
                    "type": "string",
                    "enum": ["standard", "metric", "imperial"],
                    "default": "metric",
                },
            },
        },
        request_builder=build_request,
    )


def register_elasticsearch(server: MCPServer) -> None:
    """Register tools that interact with an Elasticsearch cluster."""

    base_url = (os.getenv("ELASTICSEARCH_URL") or "").strip().rstrip("/")
    if not base_url:
        return

    api_key = os.getenv("ELASTICSEARCH_API_KEY").strip()
    username = os.getenv("ELASTICSEARCH_USERNAME", "").strip()
    password = os.getenv("ELASTICSEARCH_PASSWORD", "").strip()

    def build_search_request(payload: Dict[str, Any]) -> Dict[str, Any]:
        index = payload["index"]
        query_string = payload.get("query")
        body = payload.get("body")
        size = payload.get("size")

        if body is None:
            if query_string:
                body = {
                    "query": {
                        "multi_match": {
                            "query": query_string,
                            "fuzziness": "AUTO",
                        }
                    }
                }
            else:
                body = {"query": {"match_all": {}}}

        if not isinstance(body, dict):
            raise ValueError("Elasticsearch tool expects 'body' to be an object when provided.")

        if size is not None:
            if not isinstance(size, int) or size <= 0:
                raise ValueError("Elasticsearch 'size' must be a positive integer.")
            body["size"] = size

        headers: Dict[str, str] = {"Content-Type": "application/json"}
        if api_key:
            headers["Authorization"] = f"ApiKey {api_key}"
        elif username and password:
            token = base64.b64encode(f"{username}:{password}".encode("utf-8")).decode("utf-8")
            headers["Authorization"] = f"Basic {token}"

        url = f"{base_url}/{index}/_search"

        return {
            "method": "POST",
            "url": url,
            "headers": headers,
            "json": body,
            "timeout": payload.get("timeout", 12),
        }

    server.add_http_tool(
        name="elasticsearch.search",
        description="Execute a search against the configured Elasticsearch cluster.",
        schema={
            "type": "object",
            "required": ["index"],
            "properties": {
                "index": {
                    "type": "string",
                    "description": "Target index or index pattern (e.g., 'events-*').",
                },
                "query": {
                    "type": "string",
                    "description": "Optional natural language query to run as multi_match.",
                },
                "body": {
                    "type": "object",
                    "description": "Full Elasticsearch DSL query body. Overrides 'query' if provided.",
                },
                "size": {
                    "type": "number",
                    "description": "Maximum number of hits to return.",
                },
                "timeout": {
                    "type": "number",
                    "description": "Request timeout in seconds (default 12).",
                },
            },
        },
        request_builder=build_search_request,
    )

    def build_index_request(payload: Dict[str, Any]) -> Dict[str, Any]:
        index = payload["index"]
        document = payload["document"]
        document_id = payload.get("id")
        refresh = payload.get("refresh")

        if not isinstance(document, dict):
            raise ValueError("Elasticsearch index tool requires 'document' to be an object.")

        headers: Dict[str, str] = {"Content-Type": "application/json"}
        if api_key:
            headers["Authorization"] = f"ApiKey {api_key}"
        elif username and password:
            token = base64.b64encode(f"{username}:{password}".encode("utf-8")).decode("utf-8")
            headers["Authorization"] = f"Basic {token}"

        if document_id:
            url = f"{base_url}/{index}/_doc/{document_id}"
            method = "PUT"
        else:
            url = f"{base_url}/{index}/_doc"
            method = "POST"

        params: Dict[str, Any] = {}
        if isinstance(refresh, str):
            if refresh not in {"true", "false", "wait_for"}:
                raise ValueError("Elasticsearch 'refresh' must be 'true', 'false', or 'wait_for'.")
            params["refresh"] = refresh

        request_payload: Dict[str, Any] = {
            "method": method,
            "url": url,
            "headers": headers,
            "json": document,
            "timeout": payload.get("timeout", 12),
        }
        if params:
            request_payload["params"] = params

        return request_payload

    server.add_http_tool(
        name="elasticsearch.index",
        description="Index a single JSON document into the configured Elasticsearch cluster.",
        schema={
            "type": "object",
            "required": ["index", "document"],
            "properties": {
                "index": {
                    "type": "string",
                    "description": "Target index name (e.g., 'events-daily').",
                },
                "document": {
                    "type": "object",
                    "description": "JSON document to store.",
                },
                "id": {
                    "type": "string",
                    "description": "Optional document ID. When omitted, Elasticsearch auto-generates one.",
                },
                "refresh": {
                    "type": "string",
                    "enum": ["true", "false", "wait_for"],
                    "description": "Force refresh behavior after indexing.",
                },
                "timeout": {
                    "type": "number",
                    "description": "Request timeout in seconds (default 12).",
                },
            },
        },
        request_builder=build_index_request,
    )

    def build_indices_create_request(payload: Dict[str, Any]) -> Dict[str, Any]:
        index = payload["index"]
        settings = payload.get("settings")
        mappings = payload.get("mappings")
        aliases = payload.get("aliases")

        headers: Dict[str, str] = {"Content-Type": "application/json"}
        if api_key:
            headers["Authorization"] = f"ApiKey {api_key}"
        elif username and password:
            token = base64.b64encode(f"{username}:{password}".encode("utf-8")).decode("utf-8")
            headers["Authorization"] = f"Basic {token}"

        body: Dict[str, Any] = {}
        if isinstance(settings, dict) and settings:
            body["settings"] = settings
        if isinstance(mappings, dict) and mappings:
            body["mappings"] = mappings
        if isinstance(aliases, dict) and aliases:
            body["aliases"] = aliases

        return {
            "method": "PUT",
            "url": f"{base_url}/{index}",
            "headers": headers,
            "json": body or {},
            "timeout": payload.get("timeout", 12),
        }

    server.add_http_tool(
        name="elasticsearch.indices_create",
        description="Create an index (optionally with settings/mappings/aliases).",
        schema={
            "type": "object",
            "required": ["index"],
            "properties": {
                "index": {"type": "string", "description": "Index name to create."},
                "settings": {"type": "object", "description": "Index settings."},
                "mappings": {"type": "object", "description": "Field mappings."},
                "aliases": {"type": "object", "description": "Index aliases."},
                "timeout": {"type": "number", "description": "Timeout in seconds."},
            },
        },
        request_builder=build_indices_create_request,
    )


def register_servicenow(server: MCPServer) -> None:
    """Register ServiceNow table tools if instance credentials are available."""

    instance_url = (os.getenv("SERVICENOW_INSTANCE_URL") or "").strip().rstrip("/")
    if not instance_url:
        return

    default_fields_env = {
        "short_description": os.getenv("SERVICENOW_DEFAULT_SHORT_DESCRIPTION"),
        "description": os.getenv("SERVICENOW_DEFAULT_DESCRIPTION"),
        "impact": os.getenv("SERVICENOW_DEFAULT_IMPACT"),
        "urgency": os.getenv("SERVICENOW_DEFAULT_URGENCY"),
        "priority": os.getenv("SERVICENOW_DEFAULT_PRIORITY"),
        "category": os.getenv("SERVICENOW_DEFAULT_CATEGORY"),
        "subcategory": os.getenv("SERVICENOW_DEFAULT_SUBCATEGORY"),
        "state": os.getenv("SERVICENOW_DEFAULT_STATE"),
        "caller_id": os.getenv("SERVICENOW_DEFAULT_CALLER_ID"),
    }
    default_fields = {
        key: value for key, value in default_fields_env.items() if value not in (None, "")
    }

    oauth_token = os.getenv("SERVICENOW_OAUTH_TOKEN", "").strip()
    username = os.getenv("SERVICENOW_USERNAME", "").strip()
    password = os.getenv("SERVICENOW_PASSWORD", "").strip()

    if not oauth_token and not (username and password):
        return

    def auth_headers() -> Dict[str, str]:
        headers: Dict[str, str] = {
            "Content-Type": "application/json",
            "Accept": "application/json",
        }
        if oauth_token:
            headers["Authorization"] = f"Bearer {oauth_token}"
        else:
            token = base64.b64encode(f"{username}:{password}".encode("utf-8")).decode("utf-8")
            headers["Authorization"] = f"Basic {token}"
        return headers

    def build_create_request(payload: Dict[str, Any]) -> Dict[str, Any]:
        table = payload["table"]
        provided_fields = payload.get("fields")
        if provided_fields is not None and not isinstance(provided_fields, dict):
            raise ValueError("ServiceNow create tool expects 'fields' to be an object when provided.")
        fields = {**default_fields, **(provided_fields or {})}
        if not isinstance(table, str) or not table:
            raise ValueError("ServiceNow create tool requires non-empty string 'table'.")
        url = f"{instance_url}/api/now/table/{table}"
        return {
            "method": "POST",
            "url": url,
            "headers": auth_headers(),
            "json": fields,
            "timeout": payload.get("timeout", 15),
        }

    server.add_http_tool(
        name="servicenow.create_record",
        description="Create a record in a ServiceNow table.",
        schema={
            "type": "object",
            "required": ["table"],
            "properties": {
                "table": {
                    "type": "string",
                    "description": "ServiceNow table name, e.g. 'incident'.",
                },
                "fields": {
                    "type": "object",
                    "description": "Field/value map for the new record (optional; defaults applied if omitted).",
                },
                "timeout": {
                    "type": "number",
                    "description": "Request timeout in seconds (default 15).",
                },
            },
        },
        request_builder=build_create_request,
    )

    def build_query_request(payload: Dict[str, Any]) -> Dict[str, Any]:
        table = payload["table"]
        sysparm_query = payload.get("query")
        limit = payload.get("limit")
        if not isinstance(table, str) or not table:
            raise ValueError("ServiceNow query tool requires non-empty string 'table'.")
        params: Dict[str, Any] = {}
        if sysparm_query:
            if not isinstance(sysparm_query, str):
                raise ValueError("ServiceNow query 'query' must be a string.")
            params["sysparm_query"] = sysparm_query
        if limit is not None:
            if not isinstance(limit, int) or limit <= 0:
                raise ValueError("ServiceNow query 'limit' must be a positive integer.")
            params["sysparm_limit"] = limit
        url = f"{instance_url}/api/now/table/{table}"
        return {
            "method": "GET",
            "url": url,
            "headers": auth_headers(),
            "params": params or None,
            "timeout": payload.get("timeout", 15),
        }

    server.add_http_tool(
        name="servicenow.query_table",
        description="Query records from a ServiceNow table via sysparm parameters.",
        schema={
            "type": "object",
            "required": ["table"],
            "properties": {
                "table": {
                    "type": "string",
                    "description": "ServiceNow table name, e.g. 'incident'.",
                },
                "query": {
                    "type": "string",
                    "description": "Optional sysparm_query string (e.g., 'priority=1^state=2').",
                },
                "limit": {
                    "type": "number",
                    "description": "Maximum number of rows to return.",
                },
                "timeout": {
                    "type": "number",
                    "description": "Request timeout in seconds (default 15).",
                },
            },
        },
        request_builder=build_query_request,
    )

    # Update record with optional number→sys_id lookup to avoid 405 on some instances
    def update_record_handler(payload: Dict[str, Any], ctx) -> Dict[str, Any]:
        import json as _json
        import urllib.parse as _u
        import urllib.request as _r

        table = payload.get("table")
        sys_id = payload.get("sys_id")
        number = payload.get("number")
        fields = payload.get("fields")
        timeout = int(payload.get("timeout", 15))

        if not isinstance(table, str) or not table:
            raise ValueError("ServiceNow update tool requires non-empty string 'table'.")
        if not isinstance(fields, dict) or not fields:
            raise ValueError("ServiceNow update tool requires non-empty object 'fields'.")
        if not (isinstance(sys_id, str) and sys_id) and not (isinstance(number, str) and number):
            raise ValueError("Provide either 'sys_id' or 'number' to identify the record.")

        def _http(method: str, url: str, *, params=None, json=None):
            if params:
                qs = _u.urlencode(params)
                sep = '&' if _u.urlparse(url).query else '?'
                url = f"{url}{sep}{qs}"
            data = None
            headers = auth_headers()
            if json is not None:
                data = _json.dumps(json).encode("utf-8")
                headers["Content-Type"] = "application/json"
            req = _r.Request(url=url, method=method, headers=headers, data=data)
            with _r.urlopen(req, timeout=timeout) as resp:
                ctype = resp.headers.get_content_type()
                text = resp.read().decode("utf-8")
            if ctype == "application/json":
                return _json.loads(text)
            return {"status": "ok", "content": text}

        # Resolve sys_id if only number is provided
        if not sys_id and number:
            lookup = _http(
                "GET",
                f"{instance_url}/api/now/table/{table}",
                params={"sysparm_query": f"number={number}", "sysparm_fields": "sys_id", "sysparm_limit": 1},
            )
            try:
                items = lookup.get("result") or []
                if isinstance(items, dict):
                    items = [items]
                sys_id = items[0]["sys_id"]
            except Exception:
                raise ValueError(f"Record with number={number} not found in {table}.")

        # PATCH the record by sys_id
        result = _http(
            "PATCH",
            f"{instance_url}/api/now/table/{table}/{sys_id}",
            json=fields,
        )
        return {"request": {"table": table, "sys_id": sys_id, "fields": fields}, "response": result}

    server.register_tool(
        RegisteredTool(
            name="servicenow.update_record",
            description="Update a ServiceNow table record by sys_id or number (auto-resolves number).",
            schema={
                "type": "object",
                "required": ["table", "fields"],
                "properties": {
                    "table": {"type": "string", "description": "Table name, e.g., 'incident'."},
                    "sys_id": {"type": "string", "description": "Record sys_id (preferred)."},
                    "number": {"type": "string", "description": "Record number (e.g., 'INC0000123')."},
                    "fields": {"type": "object", "description": "Fields to update."},
                    "timeout": {"type": "number", "description": "Timeout in seconds (default 15)."},
                },
            },
            handler=update_record_handler,
        )
    )


def bootstrap_default_tools(server: MCPServer | None = None) -> MCPServer:
    """Register all built-in tools and return the server singleton."""
    srv = server or default_server
    register_openweather(srv)
    register_elasticsearch(srv)
    register_servicenow(srv)
    return srv
