from __future__ import annotations

import os
from typing import Any, Dict

from .server import MCPServer, default_server


def register_openweather(server: MCPServer) -> None:
    """Example tool that proxies the OpenWeather current conditions endpoint."""

    api_key = os.getenv("OPENWEATHER_API_KEY", "13d1e14110e9456b2cfcefedd4f76997")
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


def bootstrap_default_tools(server: MCPServer | None = None) -> MCPServer:
    """Register all built-in tools and return the server singleton."""
    srv = server or default_server
    register_openweather(srv)
    return srv
