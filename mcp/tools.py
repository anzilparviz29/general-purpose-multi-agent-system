from __future__ import annotations

import os
import base64
from datetime import datetime
from typing import Any, Dict, List, Optional, Tuple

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
            "timeout": payload.get("timeout", 50),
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
                    "description": "Request timeout in seconds (default 50).",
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
            "timeout": payload.get("timeout", 50),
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
                    "description": "Request timeout in seconds (default 50).",
                },
            },
        },
        request_builder=build_query_request,
    )

    # Allowed value helpers derived from the instance configuration
    STATE_LABELS = {
        "1": 1,
        "new": 1,
        "2": 2,
        "in progress": 2,
        "3": 3,
        "on hold": 3,
        "4": 4,
        "resolved": 4,
        "5": 5,
        "closed": 5,
        "6": 6,
        "canceled": 6,
    }
    RESOLUTION_CODES = {
        "duplicate",
        "known error",
        "no resolution provided",
        "resolved by caller",
        "resolved by change",
        "resolved by problem",
        "resolved by request",
        "solution provided",
        "workaround provided",
        "user error",
    }
    CALLER_OPTIONS = {
        "abel tuter",
        "abraham lincoln",
        "adela cervantsz",
        "aileen mottern",
        "alejandra prenatt",
        "alejandro mascall",
        "alene rabeck",
        "alfonso griglen",
        "alissa mountjoy",
        "allan schwandt",
        "allie pumphrey",
        "allyson gillispie",
        "alva pennigton",
        "alyssa biasotti",
        "amelia caputo",
        "amos linnan",
        "andrew jackson",
        "andrew och",
        "angelique schermerhorn",
        "angelo ferentz",
    }

    # Update record with optional number→sys_id lookup to avoid 405 on some instances
    def update_record_handler(payload: Dict[str, Any], ctx) -> Dict[str, Any]:
        import json as _json
        import urllib.parse as _u
        import urllib.request as _r

        table = payload.get("table")
        sys_id = payload.get("sys_id")
        number = payload.get("number")
        fields = payload.get("fields")
        timeout = int(payload.get("timeout", 30))

        if not isinstance(table, str) or not table:
            raise ValueError("ServiceNow update tool requires non-empty string 'table'.")
        if not isinstance(fields, dict) or not fields:
            raise ValueError("ServiceNow update tool requires non-empty object 'fields'.")
        if not (isinstance(sys_id, str) and sys_id) and not (isinstance(number, str) and number):
            raise ValueError("Provide either 'sys_id' or 'number' to identify the record.")

        alias_map = {
            "assignment group": "assignment_group",
            "assigned to": "assigned_to",
            "incident state": "incident_state",
            "resolution code": "resolution_code",
            "resolution notes": "resolution_notes",
            "close notes": "close_notes",
            "short description": "short_description",
            "work notes": "work_notes",
            "hold reason": "hold_reason",
            "caller": "caller_id",
            "caller id": "caller_id",
            "service offering": "service_offering",
            "business service": "business_service",
            "resolved by": "resolved_by",
            "resolved at": "resolved_at",
        }
        reference_field_map: Dict[str, Tuple[str, str]] = {
            "assignment_group": ("sys_user_group", "name"),
            "assigned_to": ("sys_user", "name"),
            "caller_id": ("sys_user", "name"),
            "business_service": ("cmdb_ci_service", "name"),
            "service_offering": ("service_offering", "name"),
            "resolved_by": ("sys_user", "name"),
        }

        def _normalize_field_key(name: Any) -> Any:
            if not isinstance(name, str) or "." not in name:
                key = name if isinstance(name, str) else name
            else:
                tokens = name.split(".")
                prefix_tokens = {
                    table.lower(),
                    "incident",
                    "task",
                    "sys_display",
                    "sys_original",
                    "ni",
                }
                while len(tokens) > 1 and tokens[0].lower() in prefix_tokens:
                    tokens.pop(0)
                key = tokens[-1] if len(tokens) == 1 else ".".join(tokens)
            if not isinstance(key, str):
                return key
            cleaned = key.strip()
            lowered = cleaned.lower()
            if lowered in alias_map:
                return alias_map[lowered]
            return lowered.replace(" ", "_").replace("-", "_")

        normalized_fields: Dict[str, Any] = {}
        for key, value in fields.items():
            new_key = _normalize_field_key(key)
            if new_key in normalized_fields and new_key != key:
                continue
            normalized_fields[new_key] = value
        fields = normalized_fields

        # Normalize state label → integer code
        def _normalize_state(value: Any) -> Optional[int]:
            if value is None:
                return None
            if isinstance(value, str):
                key = value.strip().lower()
                if key in STATE_LABELS:
                    return STATE_LABELS[key]
                if key.isdigit():
                    return int(key)
                raise ValueError(
                    "State must be one of New, In Progress, On Hold, Resolved, Closed, "
                    "Canceled or their numeric equivalents (1-6)."
                )
            if isinstance(value, (int, float)):
                return int(value)
            return None

        if "state" in fields:
            fields["state"] = _normalize_state(fields["state"])
        if "incident_state" in fields:
            fields["incident_state"] = _normalize_state(fields["incident_state"])
        if (
            isinstance(fields.get("state"), int)
            and isinstance(fields.get("incident_state"), int)
            and fields["state"] != fields["incident_state"]
        ):
            raise ValueError("state and incident_state must match when both are provided.")

        # Validate resolution_code choices
        if "resolution_code" in fields:
            rc = fields["resolution_code"]
            if isinstance(rc, str):
                label = rc.strip().lower()
                if label not in RESOLUTION_CODES:
                    raise ValueError(
                        "resolution_code must be one of: "
                        + ", ".join(sorted(code.title() for code in RESOLUTION_CODES))
                    )
                fields["resolution_code"] = label.title()
            else:
                raise ValueError("resolution_code must be a string.")

        # Validate caller options if supplied
        if "caller_id" in fields and isinstance(fields["caller_id"], str):
            caller_label = fields["caller_id"].strip().lower()
            if caller_label not in CALLER_OPTIONS:
                raise ValueError(
                    "caller_id must be one of the allowed caller names (e.g., 'Abel Tuter')."
                )
            fields["caller_id"] = caller_label.title()
        if "resolved_by" in fields and isinstance(fields["resolved_by"], str):
            resolved_label = fields["resolved_by"].strip().lower()
            if resolved_label not in CALLER_OPTIONS:
                raise ValueError(
                    "resolved_by must reference an allowed user (e.g., 'Abraham Lincoln')."
                )
            fields["resolved_by"] = resolved_label.title()

        state_code = fields.get("state")
        if state_code is None and isinstance(fields.get("incident_state"), int):
            state_code = fields["incident_state"]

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
            try:
                with _r.urlopen(req, timeout=timeout) as resp:
                    ctype = resp.headers.get_content_type()
                    text = resp.read().decode("utf-8")
            except Exception as e:  # Include response body for HTTP errors
                try:
                    import urllib.error as _e
                    if isinstance(e, _e.HTTPError):
                        err_body = e.read().decode("utf-8", errors="replace")
                        raise RuntimeError(f"HTTP {e.code} {e.reason}: {err_body}")
                except Exception:
                    pass
                raise
            if ctype == "application/json":
                return _json.loads(text)
            return {"status": "ok", "content": text}

        def _looks_like_sys_id(value: Any) -> bool:
            if not isinstance(value, str) or len(value) != 32:
                return False
            hexdigits = "0123456789abcdef"
            return all(ch in hexdigits for ch in value.lower())

        def _resolve_reference(field_name: str, value: Any) -> Any:
            if value is None or _looks_like_sys_id(value):
                return value
            config = reference_field_map.get(field_name)
            if not config or not isinstance(value, str):
                return value
            lookup_value = value.strip()
            if not lookup_value:
                return value
            ref_table, lookup_field = config
            resp = _http(
                "GET",
                f"{instance_url}/api/now/table/{ref_table}",
                params={
                    "sysparm_query": f"{lookup_field}={lookup_value}",
                    "sysparm_fields": "sys_id",
                    "sysparm_limit": 1,
                },
            )
            rows = resp.get("result") or []
            if isinstance(rows, dict):
                rows = [rows]
            try:
                return rows[0]["sys_id"]
            except (IndexError, KeyError, TypeError):
                raise ValueError(
                    f"Unable to resolve '{lookup_value}' for field '{field_name}'. "
                    f"Ensure the value matches a record in {ref_table}."
                )

        for ref_field in reference_field_map:
            if ref_field in fields:
                fields[ref_field] = _resolve_reference(ref_field, fields[ref_field])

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

        # Fetch current state (best-effort)
        current_state = None
        record_data: Dict[str, Any] = {}
        try:
            state_resp = _http(
                "GET",
                f"{instance_url}/api/now/table/{table}/{sys_id}",
                params={
                    "sysparm_fields": (
                        "state,incident_state,assignment_group,assigned_to,short_description,"
                        "description,caller_id,resolution_code,resolution_notes,resolved_by,"
                        "resolved_at,close_notes,hold_reason,work_notes"
                    )
                },
            )
            record = state_resp.get("result") or {}
            record_data = record if isinstance(record, dict) else {}
            existing_state = record_data.get("state") or record_data.get("incident_state")
            if isinstance(existing_state, str) and existing_state.isdigit():
                current_state = int(existing_state)
            elif isinstance(existing_state, int):
                current_state = existing_state
        except Exception:
            current_state = None

        desired_state = state_code
        patches: List[Dict[str, Any]]

        def _clean(data: Dict[str, Any]) -> Dict[str, Any]:
            return {k: v for k, v in data.items() if v is not None}

        # Populate required assignment defaults when moving out of New
        def derive_from_description(kind: str) -> Optional[str]:
            basis = (
                fields.get("short_description")
                or fields.get("description")
                or (
                    record_data.get("short_description")
                    if isinstance(record_data.get("short_description"), str)
                    else None
                )
                or (
                    record_data.get("description")
                    if isinstance(record_data.get("description"), str)
                    else None
                )
            )
            if not basis:
                return None
            basis = basis.strip()
            if not basis:
                return None
            if kind == "hold_reason":
                return basis[:180]
            if kind == "work_notes":
                return f"Auto note: {basis[:400]}"
            return None

        def ensure_field(field_name: str, friendly: str, default_value: Optional[str] = None) -> None:
            if field_name in fields and fields[field_name]:
                return
            existing = record_data.get(field_name)
            if isinstance(existing, dict):
                existing = existing.get("value")
            if existing:
                fields[field_name] = existing
            elif default_value is not None:
                fields[field_name] = default_value
            else:
                derived = derive_from_description(field_name)
                if derived:
                    fields[field_name] = derived
                else:
                    raise ValueError(
                        f"{friendly} is required when moving incident state; supply '{field_name}'."
                    )

        if (
            desired_state is not None
            and desired_state >= 2
            and not fields.get("assigned_to")
            and _looks_like_sys_id(fields.get("caller_id"))
        ):
            fields["assigned_to"] = fields["caller_id"]

        if desired_state is not None and desired_state >= 2:
            ensure_field("assignment_group", "Assignment group")
            ensure_field("assigned_to", "Assignee")

        if desired_state == 3:
            ensure_field("hold_reason", "Hold reason", default_value="Awaiting update from requester")
            ensure_field(
                "work_notes",
                "Work notes",
                default_value="Automatically placed on hold by orchestrator.",
            )

        if desired_state in (4, 5):
            ensure_field("resolution_code", "Resolution code", default_value="Resolved by request")
            ensure_field(
                "resolution_notes",
                "Resolution notes",
                default_value="Resolved automatically by orchestrator.",
            )
            resolved_default = fields.get("assigned_to")
            if not resolved_default:
                assigned = record_data.get("assigned_to")
                if isinstance(assigned, dict):
                    resolved_default = assigned.get("value")
            ensure_field("resolved_by", "Resolved by", default_value=resolved_default)
            if not fields.get("resolved_at"):
                fields["resolved_at"] = datetime.utcnow().strftime("%Y-%m-%d %H:%M:%S")

        if desired_state == 5:
            ensure_field("close_notes", "Close notes", default_value="Closed automatically by orchestrator.")
            ensure_field("short_description", "Short description")

        def ensure_field(field_name: str, friendly: str, default_value: Optional[str] = None) -> None:
            if field_name in fields and fields[field_name]:
                return
            existing = record_data.get(field_name)
            if isinstance(existing, dict):
                existing = existing.get("value")
            if existing:
                fields[field_name] = existing
            elif default_value is not None:
                fields[field_name] = default_value
            else:
                derived = derive_from_description(field_name)
                if derived:
                    fields[field_name] = derived
                else:
                    raise ValueError(
                        f"{friendly} is required when moving incident state; supply '{field_name}'."
                    )

        if desired_state is not None and desired_state >= 2:
            ensure_field("assignment_group", "Assignment group")
            ensure_field("assigned_to", "Assignee")

        if desired_state == 3:
            ensure_field("hold_reason", "Hold reason", default_value="Awaiting update from requester")
            ensure_field(
                "work_notes",
                "Work notes",
                default_value="Automatically placed on hold by orchestrator.",
            )

        if desired_state is None:
            patches = [_clean(fields)]
        else:
            final_fields = fields.copy()
            final_fields["state"] = desired_state
            final_fields["incident_state"] = desired_state

            patches = []
            cursor_state = current_state if isinstance(current_state, int) else desired_state

            def add_stage(state_value: int, extra: Dict[str, Any]) -> None:
                payload = {"state": state_value, "incident_state": state_value}
                payload.update(extra)
                patches.append(_clean(payload))

            if cursor_state < 2 and desired_state >= 2:
                add_stage(2, {})
                cursor_state = 2

            if cursor_state < 4 and desired_state >= 4:
                add_stage(
                    4,
                    {
                        "resolution_code": final_fields.get("resolution_code"),
                        "resolution_notes": final_fields.get("resolution_notes"),
                        "close_notes": final_fields.get("close_notes"),
                    },
                )
                cursor_state = 4

            patches.append(_clean(final_fields))

        responses: List[Dict[str, Any]] = []
        for patch in patches:
            result = _http(
                "PATCH",
                f"{instance_url}/api/now/table/{table}/{sys_id}",
                json=patch,
            )
            responses.append(result)

        return {
            "request": {"table": table, "sys_id": sys_id, "fields": fields, "patches": patches},
            "responses": responses,
        }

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
                    "timeout": {"type": "number", "description": "Timeout in seconds (default 50)."},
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
