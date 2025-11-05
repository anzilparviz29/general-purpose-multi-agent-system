from __future__ import annotations

import os
import base64
from typing import Any, Dict

from .server import MCPServer, default_server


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

    api_key = os.getenv("ELASTICSEARCH_API_KEY", "c2cxRFZKb0IycmE5dC1odFBYVDA6YWNMUlN4RjR2NWN4My1MVFJYVkVyZw==").strip()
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


def bootstrap_default_tools(server: MCPServer | None = None) -> MCPServer:
    """Register all built-in tools and return the server singleton."""
    srv = server or default_server
    register_openweather(srv)
    register_elasticsearch(srv)
    return srv
