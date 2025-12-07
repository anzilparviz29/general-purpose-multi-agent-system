"""
General-Purpose Multi‑Agent System (Orchestrator + DAG) for Azure OpenAI & Qwen
-------------------------------------------------------------------------------
Single-file, dependency-light reference implementation. Prefers Azure OpenAI and
falls back to Ollama or a deterministic **mock** mode when network models are
unavailable.

What you get:
- **Azure OpenAI client** driven by deployment/env configuration
- **Ollama client** for qwen2.5:7b with health-check and retries
- **Automatic fallback** to mock outputs when Ollama is down (or use --dry-run)
- Five agents: supervisor, Researcher, Synthesizer, Executor, Reviewer
- Orchestrator running a small **DAG** with branching & halting
- Strict **JSON I/O contracts** per agent + validation
- Shared state + per-agent scratch memory
- Circuit breaker (max steps) and structured logging
- **Self-tests** you can run without Ollama

How to use:
1) (Preferred) Provide Azure OpenAI env vars (see `.env` examples).
2) (Optional fallback) Start Ollama and pull a model:
   - `ollama serve`
   - `ollama pull qwen2.5:7b`
3) Run the demo (auto-fallback if Azure/Ollama are unreachable):
   - `python multi.py`
4) Force dry run (mock only):
   - `python multi.py --dry-run`
   - or `export DRY_RUN=1`

Config via env:
- `AZURE_OPENAI_ENDPOINT`, `AZURE_OPENAI_DEPLOYMENT_NAME`
- `AZURE_OPENAI_API_KEY`, `AZURE_OPENAI_API_VERSION`
- `AZURE_OPENAI_ALLOW_MOCK_FALLBACK` (default `1`) to keep running in mock mode when Azure fails
- `OLLAMA_HOST` (default `http://127.0.0.1:11434`)
- `QWEN_MODEL`  (default `qwen2.5:7b`)
- `DRY_RUN=1`   (force mock mode)
"""
from __future__ import annotations

import argparse
import base64
import cgi
import hashlib
import io
import json
import os
import re
import secrets
import threading
import time
import traceback
import uuid
from copy import deepcopy
from dataclasses import dataclass, field
from pathlib import Path
from datetime import datetime, timezone, timedelta
from typing import Any, Callable, Dict, Iterable, List, Optional, Tuple

import requests
from semantic_store import (
    SemanticSearchError,
    SemanticStore,
    TextExtractorError,
    detect_text,
)

# -----------------------------
# Lightweight .env loader (so we can share Azure keys)
# -----------------------------


def load_env_file(path: Path) -> None:
    if not path.exists():
        return
    try:
        for raw_line in path.read_text(encoding="utf-8").splitlines():
            line = raw_line.strip()
            if not line or line.startswith("#") or "=" not in line:
                continue
            key, value = line.split("=", 1)
            key = key.strip()
            if not key or key in os.environ:
                continue
            value = value.strip().strip('"').strip("'")
            os.environ[key] = value
    except Exception as exc:  # noqa: BLE001
        print(f"[WARN] Could not load env file {path}: {exc}")


CURRENT_DIR = Path(__file__).resolve().parent
PARENT_DIR = CURRENT_DIR.parent
# Load .env from repo root, multi/, and aero-monitor/ if present
for candidate in (
    CURRENT_DIR / ".env",
    CURRENT_DIR / "multi" / ".env",
    PARENT_DIR / "aero-monitor" / ".env",
):
    load_env_file(candidate)

GUARDRAILS_PATH = CURRENT_DIR / "guardrails.json"
DEFAULT_GUARDRAILS: Dict[str, Any] = {
    "dataAccessPolicies": [],
    "agentPolicies": [],
    "bannedContent": [],
}


def load_guardrails() -> Dict[str, Any]:
    if not GUARDRAILS_PATH.exists():
        return deepcopy(DEFAULT_GUARDRAILS)
    try:
        raw = json.loads(GUARDRAILS_PATH.read_text(encoding="utf-8"))
        if isinstance(raw, dict):
            return raw
    except Exception as exc:  # noqa: BLE001
        print(f"[WARN] Could not parse guardrails: {exc}")
    return deepcopy(DEFAULT_GUARDRAILS)


def summarize_guardrails(guardrails: Dict[str, Any]) -> str:
    sections: List[str] = []
    data_policies = guardrails.get("dataAccessPolicies") or []
    if data_policies:
        lines = ["Data access policies:"]
        for policy in data_policies:
            if not isinstance(policy, dict):
                continue
            name = policy.get("name") or "Unnamed dataset"
            read_access = "allow" if policy.get("readAccess") or policy.get("read_access") else "deny"
            write_access = "allow" if policy.get("writeAccess") or policy.get("write_access") else "deny"
            qps = policy.get("qpsLimit") or policy.get("readOperationLimit")
            contains_ppi = bool(policy.get("containsPpi") or policy.get("contains_PPI"))
            sensitivity = policy.get("sensitivity") or str(policy.get("databaseSensitivity") or "Unspecified")
            lines.append(
                f"- {name}: read={read_access}, write={write_access}, qps<= {qps or 'N/A'}, "
                f"PPI={'yes' if contains_ppi else 'no'}, sensitivity={sensitivity}"
            )
        sections.append("\n".join(lines))
    agent_policies = guardrails.get("agentPolicies") or []
    if agent_policies:
        lines = ["Agent guardrails:"]
        for policy in agent_policies:
            if not isinstance(policy, dict):
                continue
            role = policy.get("role") or policy.get("type") or "Agent"
            tone = policy.get("tone") or "Neutral"
            creativity = policy.get("creativity") or {}
            range_str = ""
            if isinstance(creativity, dict):
                range_str = f"{creativity.get('min', 1)}-{creativity.get('max', 5)}"
            sensitivity = policy.get("dataSensitivityLevel") or 1
            must_avoid = policy.get("mustAvoid") or []
            avoid_str = "; ".join(str(item) for item in must_avoid if item)
            lines.append(
                f"- {role}: tone={tone}, creativity={range_str}, sensitivity={sensitivity}"
                + (f", avoid: {avoid_str}" if avoid_str else "")
            )
        sections.append("\n".join(lines))
    banned = guardrails.get("bannedContent") or []
    if banned:
        sections.append("Banned content: " + "; ".join(str(item) for item in banned if item))
    return "\n".join(sections).strip()

# -----------------------------
# MCP setup
# -----------------------------

try:
    from mcp.server import default_server
    from mcp.tools import bootstrap_default_tools
except ModuleNotFoundError:  # pragma: no cover
    default_server = None  # type: ignore
else:
    bootstrap_default_tools(default_server)


# -----------------------------
# Utilities
# -----------------------------


def extract_json_payload(raw: str) -> Optional[str]:
    """Return best-effort JSON object/array substring from raw text."""
    if not raw:
        return None
    text = raw.strip()
    # Strip Markdown fences if present
    if text.startswith("```"):
        fence_match = re.match(r"```(?:json)?\s*(.*)```", text, flags=re.DOTALL | re.IGNORECASE)
        if fence_match:
            text = fence_match.group(1).strip()
    start = text.find("{")
    end = text.rfind("}")
    if start != -1:
        if end >= start:
            candidate = text[start : end + 1]
            return candidate
        # No closing brace – return remainder for repair attempts
        return text[start:]
    # Fall back to array extraction
    start = text.find("[")
    end = text.rfind("]")
    if start != -1:
        if end >= start:
            candidate = text[start : end + 1]
            return candidate
        return text[start:]
    return None


def _has_unclosed_quote(text: str) -> bool:
    in_string = False
    escape = False
    for ch in text:
        if escape:
            escape = False
            continue
        if ch == "\\":
            escape = True
            continue
        if ch == '"':
            in_string = not in_string
    return in_string


def _strip_trailing_commas(text: str) -> str:
    trimmed = text.rstrip()
    while trimmed.endswith(","):
        trimmed = trimmed[:-1].rstrip()
    return trimmed


def _missing_closers(text: str) -> str:
    stack: List[str] = []
    in_string = False
    escape = False
    for ch in text:
        if escape:
            escape = False
            continue
        if ch == "\\":
            escape = True
            continue
        if ch == '"':
            in_string = not in_string
            continue
        if in_string:
            continue
        if ch == "{":
            stack.append("}")
        elif ch == "[":
            stack.append("]")
        elif ch in ("}", "]"):
            if stack and stack[-1] == ch:
                stack.pop()
    return "".join(reversed(stack))


def repair_json_payload(text: str) -> Optional[str]:
    candidate = text.strip()
    if not candidate:
        return None
    candidate = candidate.replace("“", '"').replace("”", '"').replace("’", "'")
    if candidate[0] not in "{[":
        brace_index = candidate.find("{")
        bracket_index = candidate.find("[")
        indices = [idx for idx in (brace_index, bracket_index) if idx != -1]
        if not indices:
            return None
        candidate = candidate[min(indices) :].strip()
    while _has_unclosed_quote(candidate):
        candidate += '"'
    candidate = _strip_trailing_commas(candidate)
    missing = _missing_closers(candidate)
    if missing:
        candidate = f"{candidate}{missing}"
    return candidate if candidate else None


class JSONSchemaError(Exception):
    pass


def validate_json_schema(obj: Dict[str, Any], schema: Dict[str, Any], path: str = "$") -> None:
    """Ultra-light JSON schema validator (required fields + basic types).
    Supports keys: type, properties (with nested type), required.
    """
    def _type_ok(value, typ):
        if typ == "object":
            return isinstance(value, dict)
        if typ == "array":
            return isinstance(value, list)
        if typ == "string":
            return isinstance(value, str)
        if typ == "number":
            return isinstance(value, (int, float))
        if typ == "boolean":
            return isinstance(value, bool)
        return True

    stype = schema.get("type")
    if stype and not _type_ok(obj, stype):
        raise JSONSchemaError(f"Type mismatch at {path}: expected {stype}, got {type(obj).__name__}")

    if schema.get("type") == "object":
        props = schema.get("properties", {})
        required = schema.get("required", [])
        for key in required:
            if key not in obj:
                raise JSONSchemaError(f"Missing required key at {path}.{key}")
        for key, subschema in props.items():
            if key in obj:
                validate_json_schema(obj[key], subschema, path=f"{path}.{key}")


# -----------------------------
# Project configuration layer
# -----------------------------

DEFAULT_CONFIG_PATH = CURRENT_DIR / "config" / "project_default.json"
ROLE_NAMES = ("Supervisor", "Researcher", "Synthesizer", "Executor", "Reviewer")
POSTGRES_ACTION_KEYWORDS = (
    "insert",
    "update",
    "delete",
    "create",
    "drop",
    "alter",
    "query",
    "select",
    "add",
    "remove",
)
POSTGRES_CONTEXT_KEYWORDS = ("postgres", "postgresql", "database", "table", "sql")
MYSQL_ACTION_KEYWORDS = POSTGRES_ACTION_KEYWORDS
MYSQL_CONTEXT_KEYWORDS = ("mysql", "mariadb", "maria db")

TOOL_USAGE_GUIDANCE = (
    "\nTool usage:\n"
    "- If you require external data, include a `tool_requests` array in your JSON output.\n"
    "- Each request must be an object with `tool` and `input` keys (plus optional `reason`).\n"
    "- Available tools are listed under `shared_state.available_tools`.\n"
    "- After the orchestrator calls the tools, results appear in shared_state as "
    "`\"<Role>_tool_results\"`.\n"
    "- When you request tools, do not finalize your answer; wait for the rerun with results.\n"
    "- When a task mentions databases, SQL, Postgres, or MySQL you MUST call the relevant MCP tools "
    "(e.g., `postgres.execute`, `postgres.query`, `mysql.execute`, `mysql.query`) instead of only "
    "replying with example SQL.\n"
    "- Prefer tool calls whenever they can actually perform the requested work rather than "
    "describing what the user should do manually.\n"
)


@dataclass
class RoleOverride:
    prompt: Optional[str] = None
    schema: Optional[Dict[str, Any]] = None
    temperature: Optional[float] = None
    max_output_tokens: Optional[int] = None


@dataclass
class DAGOverride:
    transitions: Dict[str, Dict[str, str]] = field(default_factory=dict)


@dataclass
class ProjectConfig:
    name: str = "General Purpose"
    charter: str = ""
    roles: Dict[str, RoleOverride] = field(default_factory=dict)
    dag: DAGOverride = field(default_factory=DAGOverride)


def _merge_dicts(base: Dict[str, Any], override: Dict[str, Any]) -> Dict[str, Any]:
    result = deepcopy(base)
    for key, value in override.items():
        if isinstance(value, dict) and isinstance(result.get(key), dict):
            result[key] = _merge_dicts(result[key], value)
        else:
            result[key] = value
    return result


def load_project_config(path: Optional[str]) -> ProjectConfig:
    env_path = os.getenv("PROJECT_CONFIG_PATH")
    if path:
        config_path = Path(path).expanduser()
    elif env_path:
        config_path = Path(env_path).expanduser()
    else:
        config_path = DEFAULT_CONFIG_PATH
    if not config_path.exists():
        return ProjectConfig()
    try:
        raw = json.loads(config_path.read_text(encoding="utf-8"))
    except Exception as exc:  # noqa: BLE001
        print(f"[WARN] Could not load project config {config_path}: {exc}")
        return ProjectConfig()

    roles: Dict[str, RoleOverride] = {}
    for role, payload in raw.get("roles", {}).items():
        if not isinstance(payload, dict):
            continue
        roles[role] = RoleOverride(
            prompt=payload.get("prompt"),
            schema=payload.get("schema"),
            temperature=payload.get("temperature"),
            max_output_tokens=payload.get("max_output_tokens"),
        )

    dag_raw = raw.get("dag") or {}
    if isinstance(dag_raw, dict) and "transitions" in dag_raw and isinstance(dag_raw["transitions"], dict):
        dag_transitions = dag_raw["transitions"]
    elif isinstance(dag_raw, dict):
        dag_transitions = dag_raw
    else:
        dag_transitions = {}

    return ProjectConfig(
        name=raw.get("name", "General Purpose"),
        charter=raw.get("charter", ""),
        roles=roles,
        dag=DAGOverride(transitions=dag_transitions),
    )


# -----------------------------
# Qwen Client (Azure OpenAI or Ollama with safe fallback to mock)
# -----------------------------

class QwenClient:
    """Universal LLM client that prefers Azure OpenAI, falls back to Ollama, then mock.

    Modes:
      - "azure":  use Azure OpenAI Chat Completions
      - "ollama": use Ollama /api/chat
      - "mock":   deterministic JSON suitable for dry-run & tests
    """

    def __init__(
        self,
        model: Optional[str] = None,
        temperature: float = 0.4,
        host: Optional[str] = None,
        force_mock: bool = False,
        request_timeout: float = 60.0,
        max_retries: int = 2,
    ):
        self.model = model or os.getenv("QWEN_MODEL", "qwen2.5:7b")
        self.temperature = temperature
        self.host = host or os.getenv("OLLAMA_HOST", "http://127.0.0.1:11434")

        # Azure OpenAI configuration (preferred if available)
        self.azure_endpoint = (os.getenv("AZURE_OPENAI_ENDPOINT") or "").rstrip("/")
        self.azure_deployment = os.getenv("AZURE_OPENAI_DEPLOYMENT_NAME")
        self.azure_api_key = os.getenv("AZURE_OPENAI_API_KEY")
        self.azure_api_version = os.getenv("AZURE_OPENAI_API_VERSION", "2024-02-01")
        allow_str = (
            os.getenv("AZURE_OPENAI_ALLOW_MOCK_FALLBACK")
            or os.getenv("AZURE_OPENAI_FAIL_OPEN")
            or "1"
        ).strip().lower()
        self.azure_allow_mock_fallback = allow_str not in {"0", "false", "no"}

        timeout_override = os.getenv("OLLAMA_TIMEOUT") or os.getenv("OLLAMA_REQUEST_TIMEOUT")
        if timeout_override:
            try:
                self.request_timeout = float(timeout_override)
            except ValueError:
                print(f"[WARN] Invalid OLLAMA_TIMEOUT '{timeout_override}'. Using default {request_timeout}.")
                self.request_timeout = request_timeout
        else:
            self.request_timeout = request_timeout
        retries_override = os.getenv("OLLAMA_MAX_RETRIES")
        if retries_override:
            try:
                self.max_retries = max(1, int(retries_override))
            except ValueError:
                print(f"[WARN] Invalid OLLAMA_MAX_RETRIES '{retries_override}'. Using default {max_retries}.")
                self.max_retries = max_retries
        else:
            self.max_retries = max_retries
        tokens_override = (
            os.getenv("AZURE_OPENAI_MAX_TOKENS")
            or os.getenv("OLLAMA_NUM_PREDICT")
            or os.getenv("OLLAMA_MAX_TOKENS")
        )
        self.default_max_tokens: Optional[int] = None
        if tokens_override:
            try:
                parsed = int(tokens_override)
                if parsed > 0:
                    self.default_max_tokens = parsed
            except ValueError:
                print(f"[WARN] Invalid max token override '{tokens_override}'. Ignoring.")
        # Decide mode
        explicit_mock = force_mock or os.getenv("DRY_RUN") == "1"
        if explicit_mock:
            self.mode = "mock"
        elif self.azure_endpoint and self.azure_deployment and self.azure_api_key:
            self.mode = "azure"
        else:
            self.mode = "ollama"
            if not self._ollama_healthy():
                print(f"[WARN] Ollama at {self.host} is unreachable or has no models – switching to mock mode.")
                self.mode = "mock"

    # -------- internal helpers --------
    def _ollama_healthy(self) -> bool:
        """Quick health check: GET /api/tags (list models)."""
        import urllib.request
        url = f"{self.host}/api/tags"
        req = urllib.request.Request(url=url, method="GET")
        try:
            with urllib.request.urlopen(req, timeout=3) as resp:
                data = json.loads(resp.read().decode("utf-8"))
            # Basic check: structure contains 'models'
            return isinstance(data, dict) and "models" in data
        except Exception:
            return False

    def _ollama_chat(
        self,
        system_prompt: str,
        user_prompt: str,
        require_json: bool,
        max_output_tokens: Optional[int] = None,
    ) -> str:
        import urllib.request
        options: Dict[str, Any] = {"temperature": self.temperature}
        num_predict = max_output_tokens or self.default_max_tokens
        if num_predict:
            options["num_predict"] = num_predict
        payload = {
            "model": self.model,
            "messages": [
                {"role": "system", "content": system_prompt},
                {"role": "user", "content": user_prompt},
            ],
            **({"format": "json"} if require_json else {}),
            "options": options,
            "stream": False,
        }
        data = json.dumps(payload).encode("utf-8")
        req = urllib.request.Request(
            url=f"{self.host}/api/chat",
            data=data,
            headers={"Content-Type": "application/json"},
            method="POST",
        )
        last_err: Optional[Exception] = None
        for attempt in range(1, self.max_retries + 1):
            try:
                with urllib.request.urlopen(req, timeout=self.request_timeout) as resp:
                    payload = json.loads(resp.read().decode("utf-8"))
                msg = payload.get("message", {}).get("content", "")
                if not isinstance(msg, str):
                    raise RuntimeError("Unexpected Ollama response shape: missing message.content")
                return msg
            except Exception as e:
                last_err = e
                print(f"[WARN] Ollama call failed (attempt {attempt}/{self.max_retries}): {e}")
                time.sleep(0.5 * attempt)
        # After retries, surface a helpful error
        raise RuntimeError(
            f"Failed to call Ollama at {self.host}. Is ollama running and the model pulled? Error: {last_err}"
        )

    def _azure_chat(
        self,
        system_prompt: str,
        user_prompt: str,
        require_json: bool,
        max_output_tokens: Optional[int] = None,
    ) -> str:
        import urllib.request
        import urllib.error

        if not (self.azure_endpoint and self.azure_deployment and self.azure_api_key):
            raise RuntimeError("Azure OpenAI configuration missing required values.")

        url = (
            f"{self.azure_endpoint}/openai/deployments/"
            f"{self.azure_deployment}/chat/completions?api-version={self.azure_api_version}"
        )
        payload: Dict[str, Any] = {
            "messages": [
                {"role": "system", "content": system_prompt},
                {"role": "user", "content": user_prompt},
            ],
            "temperature": self.temperature,
        }
        token_limit = max_output_tokens or self.default_max_tokens or 2048
        payload["max_tokens"] = max(1, int(token_limit))
        if require_json:
            payload["response_format"] = {"type": "json_object"}

        data = json.dumps(payload).encode("utf-8")
        req = urllib.request.Request(
            url=url,
            data=data,
            headers={
                "Content-Type": "application/json",
                "api-key": self.azure_api_key,
            },
            method="POST",
        )

        last_err: Optional[Exception] = None
        for attempt in range(1, self.max_retries + 1):
            try:
                with urllib.request.urlopen(req, timeout=self.request_timeout) as resp:
                    payload = json.loads(resp.read().decode("utf-8"))
                choices = payload.get("choices")
                if not choices:
                    raise RuntimeError("Azure OpenAI response missing choices.")
                msg = choices[0].get("message", {}).get("content", "")
                if not isinstance(msg, str):
                    raise RuntimeError("Azure OpenAI response missing message.content.")
                return msg
            except urllib.error.HTTPError as http_err:
                body = http_err.read().decode("utf-8", errors="ignore")
                last_err = RuntimeError(f"HTTP {http_err.code}: {body or http_err.reason}")
            except Exception as err:  # noqa: BLE001
                last_err = err
            if attempt < self.max_retries:
                print(f"[WARN] Azure OpenAI call failed (attempt {attempt}/{self.max_retries}): {last_err}")
                time.sleep(0.5 * attempt)
        raise RuntimeError(f"Failed to call Azure OpenAI deployment '{self.azure_deployment}': {last_err}")

    def _mock_json(self, system_prompt: str, schema_hint: Optional[Dict[str, Any]], role: Optional[str]) -> str:
        match_role = (role or "").strip()
        match_role_lower = match_role.lower()
        if not match_role and system_prompt:
            # Fallback to basic heuristics for legacy callers
            lowered = system_prompt.lower()
            for candidate in ("supervisor", "researcher", "synthesizer", "executor", "reviewer"):
                if candidate in lowered:
                    match_role_lower = candidate
                    break
        if schema_hint:
            if match_role_lower == "supervisor":
                out = {
                    "steps": [
                        {"id": "S1", "owner": "Researcher", "goal": "Gather facts and sources"},
                        {"id": "S2", "owner": "Synthesizer", "goal": "Draft solution"},
                        {"id": "S3", "owner": "Executor", "goal": "Run tools/APIs as needed"},
                        {"id": "S4", "owner": "Reviewer", "goal": "Validate and finalize"},
                    ],
                    "needs_research": True,
                    "notes": "Focus on citations and acceptance criteria."
                }
                return json.dumps(out)
            if match_role_lower == "researcher":
                out = {
                    "findings": [
                        {"claim": "Use orchestrator + DAG for reliability.", "source": "design-notes"},
                        {"claim": "Enforce JSON schemas per agent.", "source": "best-practices"},
                    ],
                    "citations": [
                        {"title": "Design Notes", "url": "local://design-notes"},
                        {"title": "Best Practices", "url": "local://best-practices"},
                    ]
                }
                return json.dumps(out)
            if match_role_lower == "synthesizer":
                out = {
                    "draft": "Solution: Orchestrator drives a DAG (supervisor→Researcher→Synthesizer→Executor→Reviewer).",
                    "sections": [
                        {"title": "Architecture", "content": "Agents, DAG engine, shared state, budgets."},
                        {"title": "Schemas", "content": "Strict JSON contracts; validation."},
                    ]
                }
                return json.dumps(out)
            if match_role_lower == "executor":
                out = {
                    "response": "Provide final answer summary with actionable steps and cite sources as needed. (mock)",
                    "actions": [
                        {"tool": "echo", "args": {"message": "Dry-run executor"}, "status": "ok"}
                    ],
                    "artifacts": []
                }
                return json.dumps(out)
            if match_role_lower == "reviewer":
                out = {
                    "approved": True,
                    "issues": [],
                    "final": "DONE: Plan coherent; ready to deliver initial draft."
                }
                return json.dumps(out)
        return "{}"

    # -------- public API --------
    def call(
        self,
        system_prompt: str,
        user_prompt: str,
        schema_hint: Optional[Dict[str, Any]] = None,
        max_output_tokens: Optional[int] = None,
        role: Optional[str] = None,
    ) -> str:
        require_json = schema_hint is not None
        if self.mode == "mock":
            return self._mock_json(system_prompt, schema_hint, role)
        try:
            if self.mode == "azure":
                return self._azure_chat(
                    system_prompt,
                    user_prompt,
                    require_json,
                    max_output_tokens=max_output_tokens,
                )
            return self._ollama_chat(
                system_prompt,
                user_prompt,
                require_json,
                max_output_tokens=max_output_tokens,
            )
        except RuntimeError as err:
            err_msg = str(err).lower()
            transient_keywords = (
                "timed out",
                "connection refused",
                "connection reset",
                "nodename nor servname",
                "name or service not known",
            )
            azure_keywords = transient_keywords + (
                "ssl",
                "certificate verify failed",
                "http",
                "forbidden",
                "unauthorized",
                "too many requests",
                "quota",
                "rate limit",
                "service unavailable",
                "temporarily unavailable",
                "bad gateway",
                "gateway timeout",
            )
            azure_matches = any(keyword in err_msg for keyword in azure_keywords)
            if self.mode == "azure" and (azure_matches or self.azure_allow_mock_fallback):
                reason = "permanent" if azure_matches else "fail-open fallback"
                print(f"[WARN] Azure OpenAI call failed ({reason}: {err}); switching to mock mode.")
                self.mode = "mock"
                return self._mock_json(system_prompt, schema_hint, role)
            if self.mode == "ollama" and any(keyword in err_msg for keyword in transient_keywords):
                print(f"[WARN] Ollama call failed permanently ({err}); switching to mock mode.")
                self.mode = "mock"
                return self._mock_json(system_prompt, schema_hint, role)
            raise


# -----------------------------
# Agent Base + Concrete Agents
# -----------------------------

@dataclass
class AgentIO:
    schema: Dict[str, Any]
    temperature: float
    max_output_tokens: Optional[int] = None


class Agent:
    name: str
    system_prompt: str
    io: AgentIO

    def __init__(self, name: str, system_prompt: str, io: AgentIO, client: QwenClient):
        self.name = name
        prompt_parts = [
            "Output ONLY valid JSON that matches the schema.",
            TOOL_USAGE_GUIDANCE.strip(),
            system_prompt,
        ]
        self.system_prompt = "\n".join(part.strip() for part in prompt_parts if part)
        self.io = io
        self.client = client
        self.scratch: List[Dict[str, Any]] = []

    def _execute_tool_requests(
        self,
        requests: Iterable[Dict[str, Any]],
        shared_state: Dict[str, Any],
    ) -> List[Dict[str, Any]]:
        if default_server is None:
            raise RuntimeError("MCP server is not initialized; cannot satisfy tool request.")
        results: List[Dict[str, Any]] = []
        # Snapshot the set of available tool names to filter unknown ones gracefully
        try:
            available_tools = {t.get("name") for t in (default_server.list_tools() or [])}
        except Exception:
            available_tools = set()
        event_cb = shared_state.get("_event_cb")

        def _extract_display(value: Any) -> Optional[str]:
            if isinstance(value, dict):
                for key in ("display_value", "value", "name", "label"):
                    inner = value.get(key)
                    if inner:
                        return f"{inner}".strip() or None
            if isinstance(value, (int, float)):
                return f"{value}"
            if isinstance(value, str):
                trimmed = value.strip()
                return trimmed or None
            return None

        def _normalize_decision(value: Any) -> Optional[str]:
            raw = _extract_display(value)
            if not raw:
                return None
            return raw.strip().lower()

        def _maybe_block_mysql(req: Dict[str, Any]) -> Optional[str]:
            policy_state = shared_state.setdefault("_mysql_approval_state", {})
            policy = policy_state.get("policy")
            if not policy:
                auto_ctx = shared_state.get("auto_context")
                if isinstance(auto_ctx, dict):
                    raw_policy = auto_ctx.get("mysql_approval") or auto_ctx.get("approval_policy")
                    if isinstance(raw_policy, dict):
                        policy = raw_policy
                        policy_state["policy"] = policy
            if not policy or not policy.get("required"):
                return None

            approver = policy.get("approver") or "Sandipan Dutta"
            decision_field = policy.get("decision_field") or "u_agent_execution_decision"
            incident_number = policy.get("incident_number") or policy.get("number")
            sys_id = policy.get("sys_id") or policy.get("incident_sys_id")
            policy_state["policy"] = policy

            if default_server is None:
                return "MySQL execution blocked: MCP server unavailable to verify approval."
            if "servicenow.query_table" not in available_tools:
                return "MySQL execution blocked: ServiceNow query tool unavailable for approval check."

            query_value = None
            if sys_id:
                query_value = f"sys_id={sys_id}"
            elif incident_number:
                query_value = f"number={incident_number}"
            if not query_value:
                return "MySQL execution blocked: missing incident identifier for approval check."

            try:
                resp = default_server.call_tool(
                    "servicenow.query_table",
                    {"table": "incident", "query": query_value, "limit": 1},
                )
            except Exception as exc:  # noqa: BLE001
                return f"Approval check failed while querying ServiceNow: {exc}"

            rows = resp.get("result") or []
            if isinstance(rows, dict):
                rows = [rows]
            record = rows[0] if rows else None
            # Fallback: look in cached webhook events when the live query returns no rows.
            if not record:
                webhook_cache = shared_state.get("_webhook_events")
                if isinstance(webhook_cache, list):
                    for item in webhook_cache:
                        if not isinstance(item, dict):
                            continue
                        candidate = item.get("record") or item.get("payload") or item
                        if not isinstance(candidate, dict):
                            continue
                        num_match = incident_number and str(candidate.get("number", "")).strip() == incident_number
                        sys_match = sys_id and str(candidate.get("sys_id", "")).strip() == sys_id
                        if num_match or sys_match:
                            record = candidate
                            break
            # Additional fallback: check auto_context for an embedded ServiceNow record.
            if not record:
                auto_ctx = shared_state.get("auto_context")
                if isinstance(auto_ctx, dict):
                    for value in auto_ctx.values():
                        candidate = value
                        if isinstance(candidate, dict):
                            num_match = incident_number and str(candidate.get("number", "")).strip() == incident_number
                            sys_match = sys_id and str(candidate.get("sys_id", "")).strip() == sys_id
                            if num_match or sys_match:
                                record = candidate
                                break
            if not record:
                return f"MySQL execution blocked: incident {incident_number or sys_id} not found in ServiceNow."
            policy_state["last_record"] = record
            policy_state["last_checked_at"] = time.time()

            assigned_to = _extract_display(record.get("assigned_to"))
            if approver and (not assigned_to or approver.lower() not in assigned_to.lower()):
                if "servicenow.update_record" not in available_tools:
                    return f"MySQL execution blocked: cannot assign incident to {approver} (update tool unavailable)."
                try:
                    default_server.call_tool(
                        "servicenow.update_record",
                        {
                            "table": "incident",
                            "sys_id": sys_id,
                            "number": incident_number,
                            "fields": {"assigned_to": approver},
                        },
                    )
                    policy_state["assignment_updated"] = True
                except Exception as exc:  # noqa: BLE001
                    return f"MySQL execution blocked: failed to assign incident to {approver}: {exc}"

            decision_raw = (
                record.get(decision_field)
                or record.get(decision_field.lower())
                or record.get(decision_field.upper())
            )
            decision_normalized = _normalize_decision(decision_raw)
            policy_state["decision"] = decision_normalized or "pending"

            if decision_normalized in {"approve", "approved", "yes"}:
                policy_state["decision"] = "approved"
                return None
            if decision_normalized in {"decline", "declined", "reject", "rejected", "deny", "denied"}:
                return (
                    f"ServiceNow field '{decision_field}' is set to '{decision_normalized}', "
                    "so MySQL tools are blocked per the approval rule."
                )
            return (
                f"Awaiting approval from {approver} in ServiceNow field '{decision_field}' "
                f"for incident {incident_number or sys_id}. Current value: {decision_normalized or 'unset'}."
            )
        for idx, req in enumerate(requests):
            if not isinstance(req, dict):
                raise ValueError(f"{self.name} produced malformed tool request: {req!r}")
            tool_name = req.get("tool")
            if not isinstance(tool_name, str) or not tool_name:
                raise ValueError(f"{self.name} tool request missing 'tool' name: {req!r}")
            tool_input = req.get("input") or {}
            if not isinstance(tool_input, dict):
                raise ValueError(f"{self.name} tool request '{tool_name}' input must be object.")
            if available_tools and tool_name not in available_tools:
                print(f"[WARN] {self.name} requested unknown tool '{tool_name}' – skipping.")
                results.append({"request": req, "error": f"unknown tool: {tool_name}"})
                continue
            if tool_name.startswith("mysql."):
                block_reason = _maybe_block_mysql(req)
                if block_reason:
                    results.append({"request": req, "error": block_reason})
                    continue
            print(f"[TOOL] {self.name} → {tool_name} ({tool_input})")
            tool_call_id = f"{self.name}:{tool_name}:{idx}:{int(time.time()*1000)}"
            start_ts = time.time()
            if callable(event_cb):
                try:
                    event_cb(
                        {
                            "type": "tool_started",
                            "timestamp": start_ts,
                            "node": self.name,
                            "tool": tool_name,
                            "tool_call_id": tool_call_id,
                            "request": {"input": tool_input},
                        }
                    )
                except Exception:
                    pass
            try:
                response = default_server.call_tool(tool_name, tool_input)
                results.append({"request": req, "result": response})
                end_ts = time.time()
                if callable(event_cb):
                    try:
                        event_cb(
                            {
                                "type": "tool_completed",
                                "timestamp": end_ts,
                                "node": self.name,
                                "tool": tool_name,
                                "tool_call_id": tool_call_id,
                                "duration_ms": int((end_ts - start_ts) * 1000),
                                "success": True,
                            }
                        )
                    except Exception:
                        pass
            except Exception as exc:  # noqa: BLE001
                print(f"[WARN] Tool '{tool_name}' failed: {exc}")
                results.append({"request": req, "error": str(exc)})
                end_ts = time.time()
                if callable(event_cb):
                    try:
                        event_cb(
                            {
                                "type": "tool_completed",
                                "timestamp": end_ts,
                                "node": self.name,
                                "tool": tool_name,
                                "tool_call_id": tool_call_id,
                                "duration_ms": int((end_ts - start_ts) * 1000),
                                "success": False,
                                "error": str(exc),
                            }
                        )
                    except Exception:
                        pass
        bucket = shared_state.setdefault("tool_results", {}).setdefault(self.name, [])
        bucket.extend(results)
        shared_state[f"{self.name}_tool_results"] = bucket
        return results

    def act(self, task: Dict[str, Any], shared_state: Dict[str, Any]) -> Dict[str, Any]:
        max_tool_cycles = 2
        tool_cycles = 0
        last_err: Optional[Exception] = None
        while True:
            shared_view = {k: v for k, v in shared_state.items() if not k.startswith("_")}
            user_prompt = json.dumps(
                {
                    "task": task,
                    "shared_state": shared_view,
                    "instructions": f"Perform the {self.name} role and output JSON matching the schema.",
                    "schema": self.io.schema,
                },
                indent=2,
            )
            raw = self.client.call(
                self.system_prompt,
                user_prompt,
                schema_hint=self.io.schema,
                max_output_tokens=self.io.max_output_tokens,
                role=self.name,
            )
            payloads = [raw]
            extracted = extract_json_payload(raw)
            if extracted and extracted not in payloads:
                payloads.append(extracted)
                fixed = repair_json_payload(extracted)
                if fixed and fixed not in payloads:
                    payloads.append(fixed)
            fixed_raw = repair_json_payload(raw)
            if fixed_raw and fixed_raw not in payloads:
                payloads.append(fixed_raw)

            data: Optional[Dict[str, Any]] = None
            pending_tool_requests: Optional[List[Dict[str, Any]]] = None
            last_err = None

            for candidate in payloads:
                try:
                    parsed = json.loads(candidate)
                except Exception as err:  # noqa: BLE001
                    last_err = err
                    continue

                if isinstance(parsed, dict):
                    tool_requests = parsed.get("tool_requests")
                    if tool_requests:
                        if tool_cycles >= max_tool_cycles:
                            raise JSONSchemaError(f"{self.name} exceeded tool request attempts.")
                        if isinstance(tool_requests, dict):
                            tool_requests = [tool_requests]
                        if not isinstance(tool_requests, list):
                            raise ValueError(f"{self.name} tool_requests must be a list.")
                        pending_tool_requests = tool_requests  # type: ignore[assignment]
                        break

                    # Fallback: some models output actionable tool calls in `actions`
                    # as objects like { tool: "name", input: { ... }, reason?: string }.
                    # If present, treat them as tool requests.
                    maybe_actions = parsed.get("actions")
                    if isinstance(maybe_actions, list) and tool_cycles < max_tool_cycles:
                        converted: List[Dict[str, Any]] = []

                        def _normalize_request(req: Any) -> None:
                            if not isinstance(req, dict):
                                return
                            tool_name = req.get("tool")
                            if not isinstance(tool_name, str) or not tool_name:
                                return
                            tool_input = req.get("input")
                            if tool_input is None and isinstance(req.get("args"), dict):
                                tool_input = req["args"]
                            if tool_input is None:
                                tool_input = {}
                            if not isinstance(tool_input, dict):
                                return
                            converted.append({"tool": tool_name, "input": tool_input})

                        for action in maybe_actions:
                            if not isinstance(action, dict):
                                continue
                            # Direct tool call embedded on the action
                            _normalize_request(action)
                            # Or nested tool_requests collection
                            tr = action.get("tool_requests")
                            if isinstance(tr, dict):
                                _normalize_request(tr)
                            elif isinstance(tr, list):
                                for item in tr:
                                    _normalize_request(item)

                        if converted:
                            pending_tool_requests = converted
                            break

                    parsed.pop("tool_requests", None)
                    if self.name == "Supervisor":
                        if "needs_research" not in parsed:
                            steps = parsed.get("steps")
                            default_research = False
                            if isinstance(steps, list):
                                for step in steps:
                                    if not isinstance(step, dict):
                                        continue
                                    owner = step.get("owner")
                                    role = step.get("role")
                                    owner_str = owner or role
                                    if isinstance(owner_str, str) and owner_str.lower().startswith("research"):
                                        default_research = True
                                        break
                            parsed["needs_research"] = default_research
                    if self.name == "Researcher":
                        if "citations" not in parsed or not isinstance(parsed.get("citations"), list):
                            parsed["citations"] = []
                    validate_json_schema(parsed, self.io.schema)
                    data = parsed
                    break

            if pending_tool_requests is not None:
                tool_cycles += 1
                self._execute_tool_requests(pending_tool_requests, shared_state)
                continue

            if data is None and self.name == "Executor":
                for candidate in payloads:
                    try:
                        temp = json.loads(candidate)
                        if isinstance(temp, dict):
                            actions = temp.get("actions")
                            if isinstance(actions, list):
                                summaries = []
                                for act in actions:
                                    if isinstance(act, dict):
                                        desc = act.get("description") or act.get("summary")
                                        if isinstance(desc, str):
                                            summaries.append(desc)
                                if summaries:
                                    temp["response"] = " ".join(summaries)
                                    validate_json_schema(temp, self.io.schema)
                                    data = temp
                                    break
                    except Exception:  # noqa: BLE001
                        continue

            if data is None:
                raise JSONSchemaError(f"{self.name} produced invalid JSON: {last_err}\nRaw: {raw}")
            self.scratch.append(data)
            return data


# -----------------------------
# Agent Schemas
# -----------------------------

SUPERVISOR_SCHEMA = {
    "type": "object",
    "properties": {
        "steps": {"type": "array"},
        "needs_research": {"type": "boolean"},
        "notes": {"type": "string"},
    },
    "required": ["steps", "needs_research"],
}

RESEARCHER_SCHEMA = {
    "type": "object",
    "properties": {
        "findings": {"type": "array"},
        "citations": {"type": "array"},
    },
    "required": ["findings", "citations"],
}

SYNTHESIZER_SCHEMA = {
    "type": "object",
    "properties": {
        "draft": {"type": "string"},
        "sections": {"type": "array"},
    },
    "required": ["draft"],
}

EXECUTOR_SCHEMA = {
    "type": "object",
    "properties": {
        "response": {"type": "string"},
        "actions": {"type": "array"},
        "artifacts": {"type": "array"},
    },
    "required": ["response", "actions"],
}

REVIEWER_SCHEMA = {
    "type": "object",
    "properties": {
        "approved": {"type": "boolean"},
        "issues": {"type": "array"},
        "final": {"type": "string"},
        "case_summary": {"type": "string"},
    },
    "required": ["approved"],
}

# -----------------------------
# DAG + Orchestrator
# -----------------------------

@dataclass
class Transition:
    next_node: str | Callable[[Dict[str, Any], Dict[str, Any]], str]


@dataclass
class DAGNode:
    name: str
    agent: Agent
    transitions: Dict[str, Transition] = field(default_factory=dict)

    def run(self, task: Dict[str, Any], shared_state: Dict[str, Any]) -> Tuple[str, Dict[str, Any]]:
        print(f"\n[RUN] Node={self.name}")
        output = self.agent.act(task, shared_state)
        shared_state[f"{self.name}_output"] = output
        # Determine logical outcome label to choose transition
        if self.name == "Supervisor":
            outcome = "needs_research" if output.get("needs_research") else "no_research"
        elif self.name == "Reviewer":
            outcome = "approved" if output.get("approved") else "rework"
        else:
            outcome = "done"
        print(f"[OUTCOME] {self.name} → {outcome}")
        return outcome, output


class Orchestrator:
    def __init__(
        self,
        nodes: Dict[str, DAGNode],
        start: str,
        max_steps: int = 200,
        event_callback: Optional[Callable[[Dict[str, Any]], None]] = None,
        guardrails: Optional[Dict[str, Any]] = None,
    ):
        self.nodes = nodes
        self.start = start
        self.max_steps = max_steps
        self.event_callback = event_callback
        self.guardrails = guardrails or {}

    def run(self, task: Dict[str, Any]) -> Dict[str, Any]:
        shared_state: Dict[str, Any] = {"trace_id": uuid.uuid4().hex}
        events: List[Dict[str, Any]] = shared_state.setdefault("_events", [])
        client_run_id = task.get("client_run_id")
        if isinstance(client_run_id, str):
            client_run_id = client_run_id.strip()
            if client_run_id:
                shared_state["client_run_id"] = client_run_id
            else:
                client_run_id = None
        else:
            client_run_id = None
        auto_context = task.get("auto_context")
        auto_trigger = task.get("auto_trigger")
        if isinstance(auto_context, dict):
            shared_state["auto_context"] = deepcopy(auto_context)
        if isinstance(auto_trigger, str):
            shared_state["auto_trigger"] = auto_trigger
        semantic_context = task.get("semantic_context")
        if isinstance(semantic_context, dict):
            shared_state["semantic_context"] = deepcopy(semantic_context)
        incident_memory = task.get("incident_memory")
        if incident_memory is not None:
            shared_state["incident_memory"] = deepcopy(incident_memory)
        if self.guardrails:
            shared_state["guardrails"] = self.guardrails
        if default_server:
            shared_state["available_tools"] = default_server.list_tools()
        else:
            shared_state["available_tools"] = []

        def emit(event_type: str, **data: Any) -> None:
            event = {"type": event_type, "timestamp": time.time(), "trace_id": trace_id, **data}
            if client_run_id:
                event["client_run_id"] = client_run_id
            events.append(event)
            if self.event_callback:
                self.event_callback(event)

        # Allow lower layers to emit events (tools) via callback
        shared_state["_event_cb"] = emit

        steps = 0
        node_name = self.start
        trace_id = shared_state["trace_id"]
        print(f"[TRACE] Starting trace_id={trace_id}")
        emit("trace_started", trace_id=trace_id, task=task)

        while node_name and steps < self.max_steps:
            node = self.nodes[node_name]
            emit("node_started", node=node_name, step=steps + 1)
            outcome, _ = node.run(task, shared_state)
            steps += 1
            emit(
                "node_completed",
                node=node_name,
                step=steps,
                outcome=outcome,
                output=shared_state.get(f"{node_name}_output"),
            )

            trans = node.transitions.get(outcome) or node.transitions.get("*")
            if trans is None:
                print(f"[HALT] No transition for outcome '{outcome}' from node '{node_name}'.")
                emit("halted", node=node_name, outcome=outcome, reason="missing_transition")
                break

            next_val = trans.next_node
            if callable(next_val):
                node_name = next_val(task, shared_state)
            else:
                node_name = next_val

            if node_name == "DONE":
                print("[DONE] Reached terminal state.")
                emit("trace_completed", trace_id=trace_id, steps=steps, status="done")
                break

        if steps >= self.max_steps:
            print("[CIRCUIT BREAKER] Max steps reached; halting.")
            emit("trace_completed", trace_id=trace_id, steps=steps, status="circuit_breaker")
        elif node_name != "DONE":
            emit("trace_completed", trace_id=trace_id, steps=steps, status="halted")

        return shared_state


# -----------------------------
# Build the system
# -----------------------------

class LangfuseSink:
    """Best-effort Langfuse integration. No-ops if SDK/keys are missing.

    Maps orchestrator events to a Trace + Spans per agent node.
    """

    _TRACE_ID_PATTERN = re.compile(r"^[0-9a-f]{32}$")

    def __init__(self) -> None:
        self.enabled = False
        self._client = None
        self.trace_id: Optional[str] = None
        self._trace_span = None
        self._node_spans: Dict[str, Any] = {}
        self._tool_spans: Dict[str, Any] = {}
        self._active_node_key: Optional[str] = None
        self._debug = os.getenv("LANGFUSE_DEBUG", "0") == "1"
        try:
            pk = os.getenv("LANGFUSE_PUBLIC_KEY")
            sk = os.getenv("LANGFUSE_SECRET_KEY")
            host = os.getenv("LANGFUSE_BASE_URL") or os.getenv("LANGFUSE_HOST")
            if not (pk and sk):
                if self._debug:
                    print("[OBS] Langfuse disabled: missing LANGFUSE_PUBLIC_KEY/SECRET_KEY.")
                return
            try:
                from langfuse import Langfuse  # type: ignore
            except Exception as exc:  # noqa: BLE001
                print(f"[OBS] Langfuse SDK not available: {exc}")
                return
            kwargs: Dict[str, Any] = {"public_key": pk, "secret_key": sk}
            # Langfuse SDK may use host/base_url; try both
            if host:
                kwargs["host"] = host
            try:
                self._client = Langfuse(**kwargs)
                self.enabled = True
                print("[OBS] Langfuse telemetry enabled.")
            except TypeError:
                # Fallback param name
                if host:
                    kwargs.pop("host", None)
                    kwargs["base_url"] = host
                try:
                    self._client = Langfuse(**kwargs)
                    self.enabled = True
                    print("[OBS] Langfuse telemetry enabled.")
                except Exception as exc:  # noqa: BLE001
                    print(f"[OBS] Failed to initialize Langfuse: {exc}")
        except Exception as exc:  # noqa: BLE001
            print(f"[OBS] Langfuse init error: {exc}")

    def _ts(self, t: float) -> str:
        return datetime.fromtimestamp(t, tz=timezone.utc).isoformat()

    def _log(self, message: str) -> None:
        if self._debug:
            print(f"[OBS] {message}")

    def _trace_context(self) -> Optional[Dict[str, str]]:
        if not self.trace_id:
            return None
        return {"trace_id": self.trace_id}

    def _ensure_trace_id(self, raw: Optional[str]) -> Optional[str]:
        if not self._client:
            return None
        candidate = (raw or "").strip().lower()
        if candidate and self._TRACE_ID_PATTERN.fullmatch(candidate):
            return candidate
        seed = candidate or f"orchestrator-{int(time.time() * 1000)}"
        try:
            return self._client.create_trace_id(seed=seed)
        except Exception:
            # Deterministic fallback
            return hashlib.sha256(seed.encode("utf-8")).hexdigest()[:32]

    def _ts_ns(self, ts: Any) -> Optional[int]:
        try:
            return int(float(ts) * 1_000_000_000)
        except Exception:
            return None

    def _end_span(self, span: Any, timestamp: Optional[float]) -> None:
        if not span:
            return
        end_ns = self._ts_ns(timestamp)
        try:
            if end_ns is not None:
                span.end(end_time=end_ns)
            else:
                span.end()
        except Exception as exc:  # noqa: BLE001
            self._log(f"Failed to end span: {exc}")

    def _cleanup_trace(self, *, force_end: bool = False) -> None:
        if force_end:
            for span in list(self._tool_spans.values()):
                self._end_span(span, None)
            for span in list(self._node_spans.values()):
                self._end_span(span, None)
            if self._trace_span:
                self._end_span(self._trace_span, None)
        self._node_spans.clear()
        self._tool_spans.clear()
        self._active_node_key = None
        self._trace_span = None
        self.trace_id = None

    def on_event(self, event: Dict[str, Any]) -> None:
        if not self.enabled or not self._client:
            return
        et = event.get("type")
        try:
            if et == "trace_started":
                # reset any previous trace bookkeeping
                self._cleanup_trace(force_end=True)
                raw_trace_id = event.get("trace_id")
                trace_id = self._ensure_trace_id(str(raw_trace_id) if raw_trace_id else None)
                if not trace_id:
                    return
                self.trace_id = trace_id
                task = event.get("task")
                try:
                    self._trace_span = self._client.start_span(
                        trace_context={"trace_id": trace_id},
                        name="orchestrator.run",
                        input=task,
                        metadata={"trace_id": trace_id},
                    )
                except Exception as exc:  # noqa: BLE001
                    self._log(f"Failed to start Langfuse trace span: {exc}")
                    self._cleanup_trace()
                return

            if et == "node_started":
                node = str(event.get("node"))
                step = int(event.get("step", 0))
                key = f"{node}:{step}"
                parent = self._trace_span
                metadata = {"agent": node, "step": step}
                try:
                    if parent is not None:
                        span = parent.start_span(name=f"agent.{node}", metadata=metadata)
                    else:
                        span = self._client.start_span(
                            trace_context=self._trace_context(),
                            name=f"agent.{node}",
                            metadata=metadata,
                        )
                    self._node_spans[key] = span
                    self._active_node_key = key
                except Exception as exc:  # noqa: BLE001
                    self._log(f"Failed to start span for node {node}: {exc}")
                return

            if et == "node_completed":
                node = str(event.get("node"))
                step = int(event.get("step", 0))
                key = f"{node}:{step}"
                span = self._node_spans.pop(key, None)
                if span:
                    metadata = {"agent": node, "step": step, "outcome": event.get("outcome")}
                    try:
                        span.update(output=event.get("output"), metadata=metadata)
                    except Exception as exc:  # noqa: BLE001
                        self._log(f"Failed to update node span {node}: {exc}")
                    self._end_span(span, event.get("timestamp"))
                self._active_node_key = None
                return

            if et == "tool_started":
                tool_id = str(event.get("tool_call_id"))
                node = str(event.get("node"))
                tool = str(event.get("tool"))
                request = event.get("request")
                metadata = {"agent": node, "tool": tool}
                parent = self._node_spans.get(self._active_node_key or "") or self._trace_span
                try:
                    if parent is not None:
                        span = parent.start_span(name=f"tool.{tool}", input=request, metadata=metadata)
                    else:
                        span = self._client.start_span(
                            trace_context=self._trace_context(),
                            name=f"tool.{tool}",
                            input=request,
                            metadata=metadata,
                        )
                    self._tool_spans[tool_id] = span
                except Exception as exc:  # noqa: BLE001
                    self._log(f"Failed to start tool span {tool_id}: {exc}")
                return

            if et == "tool_completed":
                tool_id = str(event.get("tool_call_id"))
                node = str(event.get("node"))
                tool = str(event.get("tool"))
                span = self._tool_spans.pop(tool_id, None)
                if span:
                    metadata = {
                        "agent": node,
                        "tool": tool,
                        "success": bool(event.get("success", False)),
                    }
                    if event.get("error"):
                        metadata["error"] = event.get("error")
                    try:
                        span.update(metadata=metadata)
                    except Exception as exc:  # noqa: BLE001
                        self._log(f"Failed to update tool span {tool_id}: {exc}")
                    self._end_span(span, event.get("timestamp"))
                return

            if et == "trace_completed":
                if self._trace_span:
                    summary = {"status": event.get("status"), "steps": event.get("steps")}
                    try:
                        self._trace_span.update(output=summary, metadata=summary)
                    except Exception as exc:  # noqa: BLE001
                        self._log(f"Failed to update trace span: {exc}")
                    self._end_span(self._trace_span, event.get("timestamp"))
                    self._trace_span = None
                self._cleanup_trace(force_end=True)
        except Exception as exc:  # noqa: BLE001
            print(f"[OBS] Langfuse dispatch error: {exc}")


def build_system(
    force_mock: bool = False,
    project_config: Optional[ProjectConfig] = None,
    event_callback: Optional[Callable[[Dict[str, Any]], None]] = None,
) -> Orchestrator:
    project_config = project_config or ProjectConfig()
    guardrails = load_guardrails()
    guardrail_summary = summarize_guardrails(guardrails)
    # Per-role temperatures (you can wire these into Qwen params)
    temps = {
        "Supervisor": 0.2,
        "Researcher": 0.7,
        "Synthesizer": 0.6,
        "Executor": 0.3,
        "Reviewer": 0.2,
    }
    token_limits = {
        "Supervisor": 256,
        "Researcher": 320,
        "Synthesizer": 640,
        "Executor": 640,
        "Reviewer": 320,
    }

    def configure_role(role: str, base_prompt: str, base_schema: Dict[str, Any]) -> Tuple[str, Dict[str, Any], float, int]:
        override = project_config.roles.get(role)
        prompt_parts = [base_prompt]
        if role == "Supervisor" and project_config.charter:
            prompt_parts.append(f"Project charter:\n{project_config.charter}")
        if override and override.prompt:
            prompt_parts.append(override.prompt)
        prompt = "\n\n".join(part.strip() for part in prompt_parts if part)
        if guardrail_summary:
            prompt = f"{prompt}\n\nGuardrails (strictly follow):\n{guardrail_summary}"

        schema = deepcopy(base_schema)
        if override and override.schema:
            schema = _merge_dicts(schema, override.schema)

        temperature = override.temperature if override and override.temperature is not None else temps[role]
        max_tokens = override.max_output_tokens if override and override.max_output_tokens is not None else token_limits[role]
        temps[role] = temperature
        token_limits[role] = max_tokens
        return prompt, schema, temperature, max_tokens

    def client_for(role: str) -> QwenClient:
        return QwenClient(temperature=temps[role], force_mock=force_mock)

    supervisor_prompt, supervisor_schema, supervisor_temp, supervisor_tokens = configure_role(
        "Supervisor",
        "You are the Supervisor. Break the problem into steps, assign owners (Researcher/Synthesizer/Executor/Reviewer). Decide if research is needed.",
        SUPERVISOR_SCHEMA,
    )
    supervisor = Agent(
        name="Supervisor",
        system_prompt=supervisor_prompt,
        io=AgentIO(
            schema=supervisor_schema,
            temperature=supervisor_temp,
            max_output_tokens=supervisor_tokens,
        ),
        client=client_for("Supervisor"),
    )

    researcher_prompt, researcher_schema, researcher_temp, researcher_tokens = configure_role(
        "Researcher",
        "You are the Researcher. Gather concise facts with citations. If task.incident_memory includes similar cases, surface the reuse hint in findings. Output JSON with findings[] and citations[].",
        RESEARCHER_SCHEMA,
    )
    researcher = Agent(
        name="Researcher",
        system_prompt=researcher_prompt,
        io=AgentIO(
            schema=researcher_schema,
            temperature=researcher_temp,
            max_output_tokens=researcher_tokens,
        ),
        client=client_for("Researcher"),
    )

    synthesizer_prompt, synthesizer_schema, synthesizer_temp, synthesizer_tokens = configure_role(
        "Synthesizer",
        "You are the Synthesizer. Merge plan & findings into a coherent draft with sections. If incident_memory is available, highlight the similar case and recommended fix.",
        SYNTHESIZER_SCHEMA,
    )
    synthesizer = Agent(
        name="Synthesizer",
        system_prompt=synthesizer_prompt,
        io=AgentIO(
            schema=synthesizer_schema,
            temperature=synthesizer_temp,
            max_output_tokens=synthesizer_tokens,
        ),
        client=client_for("Synthesizer"),
    )

    executor_prompt, executor_schema, executor_temp, executor_tokens = configure_role(
        "Executor",
        "You are the Executor. Produce the final answer for the user.\n- Summarize the solution clearly with actionable steps in the `response` string.\n- If task.incident_memory or shared_state.incident_memory contains a past case, call it out (most_similar_case) and reuse the previous_fix when safe; include it in the work notes.\n- Incorporate Synthesizer content and cite Researcher sources using [n] style.\n- Include a concise Sources section referencing the provided citations.\n- Populate `actions` with structured follow-up items and `artifacts` with deliverables.\n- Finish your response; do NOT stop mid-sentence.\n- When tasks require running SQL, interacting with databases, or taking concrete actions, you MUST request the appropriate MCP tools (e.g., `postgres.execute`, `postgres.query`) and wait for their results before stating success.\n- Never claim that a database change or other side effect succeeded unless you have tool output confirming it; otherwise, explain what still needs to be done.",
        EXECUTOR_SCHEMA,
    )
    executor = Agent(
        name="Executor",
        system_prompt=executor_prompt,
        io=AgentIO(
            schema=executor_schema,
            temperature=executor_temp,
            max_output_tokens=executor_tokens,
        ),
        client=client_for("Executor"),
    )

    reviewer_prompt, reviewer_schema, reviewer_temp, reviewer_tokens = configure_role(
        "Reviewer",
        "You are the Reviewer. Check correctness, policy, and quality. If acceptable, set approved=true and include final. Else, approved=false and list issues. When auto_context/incident_memory is present, include a concise case_summary that captures telemetry and the applied fix for reuse.",
        REVIEWER_SCHEMA,
    )
    reviewer = Agent(
        name="Reviewer",
        system_prompt=reviewer_prompt,
        io=AgentIO(
            schema=reviewer_schema,
            temperature=reviewer_temp,
            max_output_tokens=reviewer_tokens,
        ),
        client=client_for("Reviewer"),
    )

    nodes = {
        "Supervisor": DAGNode(
            name="Supervisor",
            agent=supervisor,
            transitions={
                "needs_research": Transition("Researcher"),
                "no_research": Transition("Synthesizer"),
            },
        ),
        "Researcher": DAGNode(
            name="Researcher",
            agent=researcher,
            transitions={
                "done": Transition("Synthesizer"),
            },
        ),
        "Synthesizer": DAGNode(
            name="Synthesizer",
            agent=synthesizer,
            transitions={
                "done": Transition("Executor"),
            },
        ),
        "Executor": DAGNode(
            name="Executor",
            agent=executor,
            transitions={
                "done": Transition("Reviewer"),
            },
        ),
        "Reviewer": DAGNode(
            name="Reviewer",
            agent=reviewer,
            transitions={
                "approved": Transition("DONE"),
                "rework": Transition(lambda task, state: "Researcher"),
                "*": Transition("DONE"),
            },
        ),
    }

    if project_config.dag.transitions:
        for node_name, mapping in project_config.dag.transitions.items():
            if node_name not in nodes or not isinstance(mapping, dict):
                continue
            for outcome, target in mapping.items():
                if isinstance(target, str) and target.upper() == "DONE":
                    nodes[node_name].transitions[outcome] = Transition("DONE")
                elif isinstance(target, str):
                    nodes[node_name].transitions[outcome] = Transition(target)

    orch = Orchestrator(
        nodes=nodes,
        start="Supervisor",
        max_steps=200,
        event_callback=event_callback,
        guardrails=guardrails,
    )
    return orch


# -----------------------------
# Self-tests & Demo
# -----------------------------

def run_self_tests(project_config: Optional[ProjectConfig] = None) -> None:
    """Basic test cases that run even without Ollama.
    These are not exhaustive, but ensure the orchestrator completes and schemas hold.
    """
    print("\n[TEST] Running self-tests (mock mode)…")
    orch = build_system(force_mock=True, project_config=project_config)

    demo_task = {
        "title": "Self-test: orchestrator flow",
        "requirements": [
            "Five roles: Supervisor, Researcher, Synthesizer, Executor, Reviewer",
            "Strict JSON contracts",
            "Works without real API calls",
        ],
        "acceptance": [
            "Orchestrator reaches DONE",
            "Reviewer approves or requests rework",
        ],
        "budgets": {"max_steps": 50, "token_limit": 16000},
    }

    state = orch.run(demo_task)

    # --- assertions ---
    assert "Supervisor_output" in state, "Supervisor output missing"
    assert "Researcher_output" in state, "Researcher output missing"
    assert "Synthesizer_output" in state, "Synthesizer output missing"
    assert "Executor_output" in state, "Executor output missing"
    assert "Reviewer_output" in state, "Reviewer output missing"

    reviewer = state["Reviewer_output"]
    assert isinstance(reviewer.get("approved"), bool), "Reviewer approved must be boolean"

    print("[TEST] All self-tests passed.\n")


def build_task_from_inputs(
    question: Optional[str],
    task_json_path: Optional[str],
    project_config: ProjectConfig,
) -> Dict[str, Any]:
    """Return the task payload based on CLI inputs."""
    if task_json_path:
        with open(task_json_path, "r", encoding="utf-8") as fh:
            task = json.load(fh)
        if not isinstance(task, dict):
            raise ValueError(f"Task JSON at {task_json_path} must define a top-level object.")
        if project_config.name and not task.get("project_name"):
            task["project_name"] = project_config.name
        if project_config.charter and not task.get("project_charter"):
            task["project_charter"] = project_config.charter
        return task

    base_task = {
        "title": "Build a general-purpose multi-agent starter (orchestrator + DAG)",
        "requirements": [
            "Five roles: Supervisor, Researcher, Synthesizer, Executor, Reviewer",
            "Strict JSON contracts",
            "Runs with Ollama or falls back to mock",
        ],
        "acceptance": [
            "Orchestrator reaches DONE",
            "Reviewer approves or requests rework",
        ],
        "budgets": {"max_steps": 50, "token_limit": 16000},
    }

    def _needs_postgres_tool(text: Optional[str]) -> bool:
        if not text:
            return False
        lowered = text.lower()
        if not any(keyword in lowered for keyword in POSTGRES_CONTEXT_KEYWORDS):
            return False
        return any(action in lowered for action in POSTGRES_ACTION_KEYWORDS)

    def _needs_mysql_tool(text: Optional[str]) -> bool:
        if not text:
            return False
        lowered = text.lower()
        if not any(keyword in lowered for keyword in MYSQL_CONTEXT_KEYWORDS):
            return False
        return any(action in lowered for action in MYSQL_ACTION_KEYWORDS)

    needs_postgres_tool = _needs_postgres_tool(question)
    needs_mysql_tool = _needs_mysql_tool(question)

    if question:
        base_task["title"] = f"Answer user question"
        base_task["question"] = question
        base_task["requirements"] = [
            "Address the user's question directly and clearly.",
            "Use Supervisor/Researcher/Synthesizer/Executor/Reviewer roles.",
            "Cite sources when research is required.",
        ]
        base_task["acceptance"] = [
            "Final response answers the question and cites sources if claims need support.",
            "Reviewer approves or requests rework.",
        ]
        tool_hints: Dict[str, Any] = base_task.get("tool_hints", {})
        if needs_postgres_tool:
            base_task["requirements"].append(
                "Use the Postgres MCP tools (postgres.execute/postgres.query) to run the SQL and "
                "confirm results instead of describing hypothetical statements."
            )
            tool_hints["postgres_mcp_required"] = True
        if needs_mysql_tool:
            base_task["requirements"].append(
                "Use the MySQL MCP tools (mysql.execute/mysql.query) to run the SQL and confirm the "
                "results instead of providing hypothetical statements."
            )
            tool_hints["mysql_mcp_required"] = True
        if tool_hints:
            tool_hints.setdefault(
                "note",
                "The user expects actual database changes via MCP, not sample SQL.",
            )
            base_task["tool_hints"] = tool_hints
    if project_config.name:
        base_task["project_name"] = project_config.name
    if project_config.charter:
        base_task["project_charter"] = project_config.charter
    return base_task


def run_server(host: str, port: int, default_mock: bool, config_path: Optional[str]) -> None:
    """Expose a simple JSON API that the Next.js frontend can consume."""
    from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer

    config_path_str = str(Path(config_path).expanduser()) if config_path else str(DEFAULT_CONFIG_PATH)
    project_config = load_project_config(config_path_str)
    embedding_deployment = (
        os.getenv("AZURE_OPENAI_EMBEDDINGS_DEPLOYMENT_NAME")
        or os.getenv("AZURE_OPENAI_EMBEDDING_DEPLOYMENT_NAME")
        or ""
    )
    semantic_index_dir = CURRENT_DIR / "semantic_index"
    try:
        semantic_store = SemanticStore(
            data_dir=semantic_index_dir,
            azure_endpoint=os.getenv("AZURE_OPENAI_ENDPOINT"),
            azure_api_key=os.getenv("AZURE_OPENAI_API_KEY"),
            azure_api_version=os.getenv("AZURE_OPENAI_API_VERSION", "2024-02-01"),
            embeddings_deployment=embedding_deployment,
        )
    except Exception as exc:  # noqa: BLE001
        print(f"[SERVER] Semantic store disabled: {exc}")
        semantic_store = None
    admin_token = (os.getenv("KNOWLEDGE_ADMIN_TOKEN") or "").strip()
    admin_user_header = "X-Admin-User"

    def parse_csv_list(raw: Optional[str]) -> List[str]:
        if not raw:
            return []
        values: List[str] = []
        for chunk in raw.split(","):
            trimmed = chunk.strip()
            if trimmed:
                values.append(trimmed)
        return values

    def require_semantic_store() -> Optional[SemanticStore]:
        if semantic_store is None:
            print("[SERVER] Semantic store is unavailable.")
            return None
        return semantic_store

    webhook_events: List[Dict[str, Any]] = []
    # Lightweight, in-memory performance telemetry for observability
    perf_history: List[Dict[str, Any]] = []  # entries: {ts, duration_ms, success}
    thumbs_up = 0
    thumbs_down = 0
    PERF_HISTORY_MAX = 200
    recent_runs: List[Dict[str, Any]] = []  # {ts, duration_ms, success, trace_id, trigger, auto_context}
    # Long-lived Langfuse sink to keep its worker alive between requests
    lf_sink = LangfuseSink()
    recent_runs: List[Dict[str, Any]] = []  # {ts, duration_ms, success, trace_id, trigger, auto_context}
    live_events: List[Dict[str, Any]] = []
    live_events_lock = threading.Lock()
    live_cursor = 0
    LIVE_EVENTS_MAX = 1000
    servicenow_instance = (os.getenv("SERVICENOW_INSTANCE_URL") or "").strip().rstrip("/")
    servicenow_oauth = (os.getenv("SERVICENOW_OAUTH_TOKEN") or "").strip()
    servicenow_username = (os.getenv("SERVICENOW_USERNAME") or "").strip()
    servicenow_password = (os.getenv("SERVICENOW_PASSWORD") or "").strip()
    # Enable auto-run by default so ServiceNow webhooks immediately trigger the orchestrator.
    auto_run_enabled = True
    AUTO_RUN_HISTORY_MAX = 200
    auto_run_incidents: Dict[str, float] = {}
    speed_api_base = (os.getenv("SPEED_API_BASE") or "http://127.0.0.1:5019").rstrip("/")
    loopback_host = "127.0.0.1" if host in ("0.0.0.0", "::") else host or "127.0.0.1"
    firebase_url = (
        os.getenv("FIREBASE_DHT11_URL")
        or os.getenv("FIREBASE_RTDB_URL")
        or os.getenv("FIREBASE_SENSOR_URL")
        or ""
    ).strip()
    firebase_threshold = float(os.getenv("FIREBASE_TEMP_THRESHOLD", "38"))
    firebase_poll_seconds = float(os.getenv("FIREBASE_POLL_SECONDS", "10"))
    firebase_cooldown_seconds = float(os.getenv("FIREBASE_ISSUE_COOLDOWN_SECONDS", "180"))
    firebase_system_id = os.getenv("FIREBASE_SYSTEM_ID", "Motor-01").strip() or "Motor-01"
    firebase_fallback_vibration = float(os.getenv("FIREBASE_FALLBACK_VIBRATION", "9.2"))
    firebase_fallback_movement = os.getenv("FIREBASE_FALLBACK_MOVEMENT", "stalled").strip() or "stalled"
    last_firebase_trigger: float = 0.0

    def sn_headers() -> Optional[Dict[str, str]]:
        if not servicenow_instance:
            return None
        headers: Dict[str, str] = {"Accept": "application/json"}
        if servicenow_oauth:
            headers["Authorization"] = f"Bearer {servicenow_oauth}"
            return headers
        if servicenow_username and servicenow_password:
            token = base64.b64encode(f"{servicenow_username}:{servicenow_password}".encode("utf-8")).decode(
                "utf-8"
            )
            headers["Authorization"] = f"Basic {token}"
            return headers
        return None

    def extract_record(entry: Dict[str, Any]) -> Optional[Dict[str, Any]]:
        record = entry.get("record")
        if isinstance(record, dict):
            return record
        payload = entry.get("payload")
        if isinstance(payload, dict):
            result = payload.get("result")
            if isinstance(result, dict):
                return result
            return payload
        return None

    def ingest_servicenow_payload(payload: Dict[str, Any]) -> Dict[str, Any]:
        entry = {
            "received_at": time.time(),
            "source": "local",
            "payload": payload,
            "record": payload.get("result") if isinstance(payload, dict) else None,
        }
        webhook_events.append(entry)
        if auto_run_enabled:
            record = extract_record(entry) or {}
            prompt_data: Optional[Tuple[str, Dict[str, Any]]] = None
            context_key = ""
            auto_label = "servicenow_transformer"
            prompt_data = build_transformer_prompt(record)
            if prompt_data:
                context_key = "transformer"
            else:
                mysql_prompt = build_mysql_prompt(record)
                if mysql_prompt:
                    prompt_data = mysql_prompt
                    context_key = "mysql"
                    auto_label = "servicenow_mysql"
                else:
                    pg_prompt = build_postgres_prompt(record)
                    if pg_prompt:
                        prompt_data = pg_prompt
                        context_key = "postgres"
                        auto_label = "servicenow_postgres"
            if prompt_data and context_key:
                question, derived_fields = prompt_data
                entry[f"{context_key}_details"] = derived_fields
                auto_client_id: Optional[str] = None
                incident_key = ""
                number = record.get("number")
                if isinstance(number, str) and number.strip():
                    incident_key = number.strip()
                else:
                    sys_id = record.get("sys_id")
                    if isinstance(sys_id, str) and sys_id.strip():
                        incident_key = sys_id.strip()
                decision_raw = pick_value(record, "u_agent_execution_decision") or derived_fields.get(
                    "approval_decision"
                )
                allow_repeat = bool(decision_raw) or context_key == "mysql"
                if mark_auto_trigger(incident_key or f"entry-{len(webhook_events)}", allow_repeat=allow_repeat):
                    context_payload: Optional[Dict[str, Any]] = {
                        context_key: derived_fields,
                        "source_incident": incident_key
                        or derived_fields.get("incident_number")
                        or "untracked",
                        "servicenow_record": record,
                    }
                    if context_key == "mysql":
                        approval_policy = build_mysql_approval_policy(record)
                        if approval_policy:
                            context_payload["mysql_approval"] = approval_policy
                    auto_client_id = trigger_auto_run(
                        question,
                        context_payload,
                        auto_trigger_label=auto_label,
                    )
                if auto_client_id:
                    entry["auto_run_client_id"] = auto_client_id
        return entry

    def refresh_servicenow_records(event_slice: List[Dict[str, Any]]) -> None:
        if not event_slice or not servicenow_instance:
            return
        headers = sn_headers()
        if not headers:
            return
        numbers: List[str] = []
        seen = set()
        for entry in event_slice:
            record = extract_record(entry)
            if not record:
                continue
            number = record.get("number")
            if isinstance(number, str) and number not in seen:
                seen.add(number)
                numbers.append(number)
        if not numbers:
            return

        import urllib.parse
        import urllib.request

        latest: Dict[str, Dict[str, Any]] = {}
        chunk_size = 25
        for start in range(0, len(numbers), chunk_size):
            chunk = numbers[start : start + chunk_size]
            params = urllib.parse.urlencode(
                {
                    "sysparm_query": f"numberIN{','.join(chunk)}",
                    "sysparm_fields": (
                        "sys_id,number,short_description,description,state,priority,u_agent_execution_decision"
                    ),
                    "sysparm_limit": str(len(chunk)),
                }
            )
            url = f"{servicenow_instance}/api/now/table/incident?{params}"
            req = urllib.request.Request(url=url, headers=headers, method="GET")
            try:
                with urllib.request.urlopen(req, timeout=10) as resp:
                    payload = json.loads(resp.read().decode("utf-8") or "{}")
            except Exception as exc:  # noqa: BLE001
                print(f"[SERVER] Failed to refresh ServiceNow records: {exc}")
                return
            for row in payload.get("result") or []:
                if isinstance(row, dict) and isinstance(row.get("number"), str):
                    latest[row["number"]] = row

        if not latest:
            return

        for entry in event_slice:
            record = extract_record(entry) or {}
            number = record.get("number")
            if not isinstance(number, str):
                continue
            updated = latest.get(number)
            if not updated:
                continue
            merged = {**record, **updated}
            entry["record"] = merged

    def prepare_webhook_view(limit: int) -> List[Dict[str, Any]]:
        if not webhook_events:
            return []
        slice_view = webhook_events[-limit:]
        refresh_servicenow_records(slice_view)
        return slice_view

    def poll_firebase_loop() -> None:
        nonlocal last_firebase_trigger
        if not firebase_url:
            print("[FIREBASE] Skipping Firebase poller (FIREBASE_DHT11_URL not set).")
            return
        print(
            "[FIREBASE] Polling Realtime Database at "
            f"{firebase_url} every {firebase_poll_seconds}s (threshold {firebase_threshold}C, cooldown {firebase_cooldown_seconds}s)"
        )
        while True:
            try:
                resp = requests.get(firebase_url, timeout=5)
                if resp.status_code != 200:
                    raise RuntimeError(f"status {resp.status_code}")
                data = resp.json() if resp.content else {}
                temp = None
                hum = None
                if isinstance(data, dict):
                    if isinstance(data.get("temperature"), (int, float)):
                        temp = float(data["temperature"])
                    if isinstance(data.get("humidity"), (int, float)):
                        hum = float(data["humidity"])
                if temp is None:
                    time.sleep(firebase_poll_seconds)
                    continue
                now = time.time()
                if temp >= firebase_threshold:
                    cooldown_left = (last_firebase_trigger + firebase_cooldown_seconds) - now
                    if cooldown_left > 0:
                        print(
                            f"[FIREBASE] Temp {temp:.1f}C above threshold; cooldown {cooldown_left:.0f}s remaining."
                        )
                        time.sleep(firebase_poll_seconds)
                        continue
                    logs = [
                        "Motor-01 thermal derate required",
                        f"[telemetry] temp={temp:.1f}C vibration={firebase_fallback_vibration}mm/s movement={firebase_fallback_movement}",
                        "[anomaly] heat rising; similar to last week's failure",
                        "[safety] auto-throttle before shutdown",
                        "Use the desk-procedures temperature bands to compute the new speed and update MySQL accordingly. Verify after update. Use table servo_settings",
                    ]
                    incident_number = f"SIM-FB{int(now)}"
                    record = {
                        "number": incident_number,
                        "short_description": f"{firebase_system_id} thermal derate required",
                        "description": "\n".join(logs),
                        "u_system_id": firebase_system_id,
                        "u_temperature_c": temp,
                        "u_vibration": firebase_fallback_vibration,
                        "u_movement": 0 if firebase_fallback_movement == "stalled" else 1,
                        "u_prediction": "Auto-derate requested due to temperature crossing threshold.",
                        "category": "predictive_maintenance",
                    }
                    ingest_servicenow_payload({"result": record})
                    last_firebase_trigger = now
                    print(f"[FIREBASE] Injected incident {incident_number} for temp {temp:.1f}C")
                time.sleep(firebase_poll_seconds)
            except Exception as exc:  # noqa: BLE001
                print(f"[FIREBASE] Poll error: {exc}")
                time.sleep(firebase_poll_seconds)
    threading.Thread(target=poll_firebase_loop, daemon=True).start()

    def pick_value(record: Dict[str, Any], *keys: str) -> Optional[str]:
        for key in keys:
            value = record.get(key)
            if isinstance(value, dict):
                display = value.get("display_value") or value.get("value") or value.get("name")
                if isinstance(display, str):
                    value = display
            if isinstance(value, (int, float)):
                value = f"{value}"
            if isinstance(value, str):
                trimmed = value.strip()
                if trimmed:
                    return trimmed
        return None

    def format_coordinates(lat: Any, lon: Any) -> Optional[str]:
        def normalize(v: Any) -> Optional[str]:
            if isinstance(v, (int, float)):
                return f"{v}"
            if isinstance(v, str):
                stripped = v.strip()
                if stripped:
                    return stripped
            return None

        lat_val = normalize(lat)
        lon_val = normalize(lon)
        if lat_val or lon_val:
            if lat_val and lon_val:
                return f"{lat_val}, {lon_val}"
            return lat_val or lon_val
        return None

    def build_mysql_approval_policy(record: Dict[str, Any]) -> Optional[Dict[str, Any]]:
        if semantic_store is None:
            return None
        incident_number = pick_value(record, "number", "sys_id")
        sys_id = pick_value(record, "sys_id")
        short = pick_value(record, "short_description") or ""
        desc = pick_value(record, "description") or ""
        text_blob = "\n".join(part for part in (short, desc) if part).strip()
        queries = [
            "mysql incident execution approval",
            "mysql agent execution decision rule",
        ]
        if text_blob:
            queries.append(f"MySQL approval policy for: {text_blob}")
        seen_rules = set()
        for query in queries:
            try:
                matches = semantic_store.search(query, top_k=5)
            except Exception as exc:  # noqa: BLE001
                print(f"[SERVER] Semantic search for MySQL approval failed: {exc}")
                return None
            for match in matches:
                text = (match.get("text") or "").strip()
                if not text:
                    continue
                lowered = text.lower()
                key = f"{match.get('doc_id')}:{match.get('chunk_id')}"
                if key in seen_rules:
                    continue
                seen_rules.add(key)
                if "mysql" not in lowered or "approval" not in lowered:
                    continue
                approver = None
                if "sandipan" in lowered:
                    approver = "Sandipan Dutta"
                else:
                    name_match = re.search(
                        r"(?:approval|approve)\s+(?:by|from|requires)\s+([A-Za-z][\w]+\s+[A-Za-z][\w]+)",
                        text,
                        flags=re.IGNORECASE,
                    )
                    if name_match:
                        approver = name_match.group(1).strip()
                decision_field = "u_agent_execution_decision"
                if "u_agent_execution_decision" in lowered:
                    decision_field = "u_agent_execution_decision"
                policy = {
                    "required": True,
                    "approver": approver,
                    "decision_field": decision_field,
                    "incident_number": incident_number,
                    "sys_id": sys_id,
                    "rule_doc_id": match.get("doc_id"),
                    "rule_chunk_id": match.get("chunk_id"),
                    "rule_title": match.get("title"),
                }
                if text:
                    policy["rule_snippet"] = text[:600]
                return policy
        return None

    def mark_auto_trigger(key: str, *, allow_repeat: bool = False) -> bool:
        if not key:
            return True
        if key in auto_run_incidents and not allow_repeat:
            return False
        auto_run_incidents[key] = time.time()
        if len(auto_run_incidents) > AUTO_RUN_HISTORY_MAX:
            overflow = len(auto_run_incidents) - AUTO_RUN_HISTORY_MAX
            for old_key in sorted(auto_run_incidents, key=lambda k: auto_run_incidents[k])[:overflow]:
                auto_run_incidents.pop(old_key, None)
        return True

    def compute_auto_resolution_stats(history_days: int = 14) -> Dict[str, Any]:
        cutoff_date = datetime.utcnow().date() - timedelta(days=history_days - 1)
        buckets: Dict[str, Dict[str, int]] = {}
        total_resolution = 0
        total_assign = 0
        last_new_ticket: Optional[float] = None
        last_updated_ticket: Optional[datetime] = None

        def parse_servicenow_timestamp(value: Optional[str]) -> Optional[datetime]:
            if not value:
                return None
            raw = value.strip()
            formats = (
                "%Y-%m-%d %H:%M:%S",
                "%Y-%m-%d %H:%M:%S%z",
                "%Y-%m-%dT%H:%M:%SZ",
                "%Y-%m-%dT%H:%M:%S%z",
                "%Y-%m-%dT%H:%M:%S",
            )
            for fmt in formats:
                try:
                    parsed = datetime.strptime(raw, fmt)
                    if parsed.tzinfo is None:
                        parsed = parsed.replace(tzinfo=timezone.utc)
                    return parsed
                except Exception:
                    continue
            return None

        def classify_entry(rec: Dict[str, Any], raw_entry: Dict[str, Any]) -> str:
            if raw_entry.get("mysql_details"):
                return "auto_resolution"
            short = pick_value(rec, "short_description") or ""
            desc = pick_value(rec, "description") or ""
            blob = "\n".join(part for part in (short, desc) if part).lower()
            if any(keyword in blob for keyword in MYSQL_CONTEXT_KEYWORDS):
                return "auto_resolution"
            return "auto_assign"

        for entry in webhook_events:
            ts = entry.get("received_at")
            if not isinstance(ts, (int, float)):
                continue
            last_new_ticket = max(last_new_ticket or ts, ts)
            record = extract_record(entry) or {}
            category = classify_entry(record, entry)
            if category == "auto_resolution":
                total_resolution += 1
            else:
                total_assign += 1

            # Prefer the ServiceNow inserted_at/updated timestamps to place bars on the correct date.
            inserted_raw = pick_value(record, "inserted_at")
            updated_raw = pick_value(record, "sys_updated_on")
            parsed_inserted = parse_servicenow_timestamp(inserted_raw) if inserted_raw else None
            parsed_updated = parse_servicenow_timestamp(updated_raw) if updated_raw else None
            if parsed_updated:
                last_updated_ticket = parsed_updated if last_updated_ticket is None else max(last_updated_ticket, parsed_updated)

            day_dt = parsed_inserted or (datetime.fromtimestamp(ts, tz=timezone.utc))
            day = day_dt.date()
            if day < cutoff_date:
                continue
            key = day.isoformat()
            bucket = buckets.setdefault(key, {"auto_resolution": 0, "auto_assign": 0})
            bucket[category] += 1

        history: List[Dict[str, Any]] = []
        for i in range(history_days):
            day = cutoff_date + timedelta(days=i)
            key = day.isoformat()
            bucket = buckets.get(key, {"auto_resolution": 0, "auto_assign": 0})
            history.append({"date": key, **bucket})

        # If there were incidents but no per-day buckets (e.g., missing inserted_at), synthesize a single day.
        has_activity = any((item.get("auto_resolution", 0) + item.get("auto_assign", 0)) > 0 for item in history)
        if not has_activity and (total_resolution + total_assign) > 0:
            if last_new_ticket:
                synth_date = datetime.fromtimestamp(last_new_ticket, tz=timezone.utc).date()
            elif last_updated_ticket:
                synth_date = last_updated_ticket.date()
            else:
                synth_date = datetime.utcnow().date()
            history = [
                {
                    "date": synth_date.isoformat(),
                    "auto_resolution": total_resolution,
                    "auto_assign": total_assign,
                }
            ]

        def format_ts(epoch: Optional[float]) -> Optional[str]:
            if epoch is None:
                return None
            return datetime.fromtimestamp(epoch, tz=timezone.utc).strftime("%Y-%m-%d %H:%M:%S %Z")

        def format_dt(dt: Optional[datetime]) -> Optional[str]:
            if dt is None:
                return None
            return dt.astimezone(timezone.utc).strftime("%Y-%m-%d %H:%M:%S %Z")

        total = total_resolution + total_assign
        resolution_pct = (total_resolution / total * 100.0) if total else 0.0
        assign_pct = (total_assign / total * 100.0) if total else 0.0

        return {
            "history": history,
            "summary": {
                "auto_resolution": total_resolution,
                "auto_assign": total_assign,
                "auto_resolution_pct": resolution_pct,
                "auto_assign_pct": assign_pct,
            },
            "last_new_ticket_at": format_ts(last_new_ticket),
            "last_updated_ticket_at": format_dt(last_updated_ticket) or format_ts(last_new_ticket),
        }

    def extract_incident_id(auto_ctx: Any) -> Optional[str]:
        if not isinstance(auto_ctx, dict):
            return None
        for key in ("source_incident", "incident_number", "incident_id", "number", "sys_id"):
            raw = auto_ctx.get(key)
            if isinstance(raw, (int, float, str)):
                candidate = str(raw).strip()
                if candidate:
                    return candidate
        for value in auto_ctx.values():
            if not isinstance(value, dict):
                continue
            for key in ("incident_number", "incident_id", "number", "sys_id"):
                raw = value.get(key)
                if isinstance(raw, (int, float, str)):
                    candidate = str(raw).strip()
                    if candidate:
                        return candidate
        return None

    TELEMETRY_KEYS = ("temp", "temperature", "vibration", "power", "speed", "current", "voltage", "humidity", "servo", "movement")

    def extract_telemetry_snapshot(auto_ctx: Any) -> Dict[str, Any]:
        telemetry: Dict[str, Any] = {}
        if not isinstance(auto_ctx, dict):
            return telemetry

        def harvest(payload: Any, prefix: str = "") -> None:
            if not isinstance(payload, dict):
                return
            for key, value in payload.items():
                lowered = key.lower()
                label = f"{prefix}{key}" if prefix else key
                if isinstance(value, (int, float, str)):
                    if any(token in lowered for token in TELEMETRY_KEYS):
                        telemetry[label] = value
                elif isinstance(value, dict):
                    if any(token in lowered for token in ("servo", "motor")):
                        for sub_k, sub_v in value.items():
                            if isinstance(sub_v, (int, float, str)):
                                telemetry[f"{label}.{sub_k}"] = sub_v
                    harvest(value, prefix=f"{label}.")

        harvest(auto_ctx)
        for key in ("servicenow_record", "mysql", "postgres", "transformer"):
            harvest(auto_ctx.get(key), prefix=f"{key}.")
        for value in auto_ctx.values():
            if isinstance(value, dict):
                harvest(value)
        return telemetry

    def build_incident_memory_query(auto_ctx: Optional[Dict[str, Any]], question: Optional[str]) -> Optional[str]:
        parts: List[str] = []
        has_signal = isinstance(auto_ctx, dict) or (
            isinstance(question, str)
            and any(token in question.lower() for token in ("incident", "servo", "motor", "temperature", "vibration"))
        )
        if not has_signal:
            return None
        if isinstance(question, str) and question.strip():
            parts.append(question.strip())
        record = auto_ctx.get("servicenow_record") if isinstance(auto_ctx, dict) else None
        if isinstance(record, dict):
            short = pick_value(record, "short_description")
            desc = pick_value(record, "description")
            if short:
                parts.append(f"Short description: {short}")
            if desc:
                parts.append(f"Description: {desc}")
        telemetry = extract_telemetry_snapshot(auto_ctx) if isinstance(auto_ctx, dict) else {}
        if telemetry:
            try:
                parts.append("Telemetry: " + json.dumps(telemetry, default=str, sort_keys=True))
            except Exception:
                parts.append(f"Telemetry: {telemetry}")
        if not parts:
            return None
        return "\n".join(parts).strip()

    def find_similar_incident(auto_ctx: Optional[Dict[str, Any]], question: Optional[str]) -> Optional[Dict[str, Any]]:
        if semantic_store is None:
            return None
        query_text = build_incident_memory_query(auto_ctx, question)
        if not query_text:
            return None
        try:
            matches = semantic_store.search(query_text, top_k=3, filters={"tags": ["ai-memory", "incident", "case"]})
        except SemanticSearchError as exc:
            print(f"[SERVER] Incident memory search failed: {exc}")
            return None
        if not matches:
            return None
        trimmed_matches: List[Dict[str, Any]] = []
        for match in matches[:3]:
            trimmed_matches.append(
                {
                    "doc_id": match.get("doc_id"),
                    "chunk_id": match.get("chunk_id"),
                    "score": match.get("score"),
                    "title": match.get("title"),
                    "text": (match.get("text") or "")[:400],
                    "metadata": match.get("metadata"),
                }
            )
        top = matches[0]
        meta = top.get("metadata") or {}
        case_id = meta.get("incident_id") or top.get("doc_id")
        top_score = top.get("score") or 0.0
        previous_fix = meta.get("fix_summary") or meta.get("case_summary") or (top.get("text") or "")[:200]
        reason = f"Semantic match score {top_score:.2f}"
        snippet = (top.get("text") or "").strip()
        if snippet:
            reason = f"{reason}; snippet: {snippet[:160]}"
        return {
            "query": query_text,
            "matches": trimmed_matches,
            "most_similar_case": case_id,
            "similarity_reason": reason,
            "previous_fix": previous_fix,
        }

    def persist_incident_memory(shared_state: Dict[str, Any]) -> Optional[Dict[str, Any]]:
        if semantic_store is None:
            return None
        auto_ctx = shared_state.get("auto_context")
        if not isinstance(auto_ctx, dict):
            return None
        incident_id = extract_incident_id(auto_ctx)
        if not incident_id:
            return None
        reviewer_out = shared_state.get("Reviewer_output") or {}
        if reviewer_out.get("approved") is not True:
            return None
        executor_out = shared_state.get("Executor_output") or {}
        summary = reviewer_out.get("case_summary") or reviewer_out.get("final") or executor_out.get("response")
        telemetry = extract_telemetry_snapshot(auto_ctx)
        record = auto_ctx.get("servicenow_record") if isinstance(auto_ctx, dict) else None

        def safe_dump(obj: Any, limit: int = 1200) -> str:
            try:
                text = json.dumps(obj, default=str, sort_keys=True)
            except Exception:
                text = str(obj)
            return text if len(text) <= limit else f"{text[:limit]}... [truncated]"

        telemetry_text = safe_dump(telemetry) if telemetry else "none"
        record_text = safe_dump(record) if record else ""
        parts = [
            f"Incident {incident_id} resolution memory",
            f"Auto-trigger: {shared_state.get('auto_trigger') or 'manual'}",
            f"Summary: {summary or 'n/a'}",
            f"Telemetry snapshot: {telemetry_text}",
        ]
        if record_text:
            parts.extend(["Context record:", record_text])
        fix_summary = summary or executor_out.get("response") or ""
        try:
            result = semantic_store.ingest_document(
                text="\n".join(parts),
                title=f"Incident {incident_id} resolution",
                source_filename=f"{incident_id}_resolution.txt",
                content_type="text/plain",
                tags=["incident", "ai-memory", "case"],
                metadata={
                    "incident_id": incident_id,
                    "auto_trigger": shared_state.get("auto_trigger"),
                    "fix_summary": fix_summary,
                    "case_summary": summary,
                    "telemetry": telemetry,
                },
                doc_id=f"case-{incident_id}",
                description=summary or reviewer_out.get("final"),
                uploader="ai-memory",
            )
        except SemanticSearchError as exc:
            print(f"[SERVER] Failed to store incident memory: {exc}")
            return None
        saved_doc = result.get("doc") if isinstance(result, dict) else None
        return {"doc_id": saved_doc.get("doc_id") if isinstance(saved_doc, dict) else None, "incident_id": incident_id}

    def record_live_event(event: Dict[str, Any]) -> None:
        nonlocal live_cursor
        try:
            snapshot = json.loads(json.dumps(event, default=str))
        except Exception:
            snapshot = {
                "type": event.get("type"),
                "timestamp": event.get("timestamp"),
                "trace_id": event.get("trace_id"),
            }
            if event.get("client_run_id"):
                snapshot["client_run_id"] = event.get("client_run_id")
        with live_events_lock:
            live_cursor += 1
            snapshot["seq"] = live_cursor
            live_events.append(snapshot)
            if len(live_events) > LIVE_EVENTS_MAX:
                del live_events[: len(live_events) - LIVE_EVENTS_MAX]

    def fetch_live_events(cursor: int, trace_filter: Optional[str], client_filter: Optional[str]) -> Tuple[List[Dict[str, Any]], int]:
        with live_events_lock:
            results = []
            for entry in live_events:
                seq = entry.get("seq")
                if isinstance(seq, int) and cursor and seq <= cursor:
                    continue
                if trace_filter and str(entry.get("trace_id") or "") != trace_filter:
                    continue
                if client_filter and str(entry.get("client_run_id") or "") != client_filter:
                    continue
                results.append(entry)
            next_cursor = live_events[-1]["seq"] if live_events else cursor
        return results, next_cursor

    LOCATION_SENTENCE_SPLIT = re.compile(r"(?<=[.!?])\s+|\n+")
    COORDINATE_RE = re.compile(r"(?P<lat>-?\d{1,3}\.\d+)\s*,\s*(?P<lon>-?\d{1,3}\.\d+)")
    ACTUAL_LOCATION_KEYWORDS = (
        "actual",
        "found",
        "observed",
        "physically",
        "field",
        "installed",
        "current location",
        "present location",
        "correct location",
        "on site",
    )
    LISTED_LOCATION_KEYWORDS = (
        "listed",
        "expected",
        "recorded",
        "gis",
        "database",
        "inventory",
        "previous",
        "old location",
        "mapped",
    )
    SERIAL_FIELDS = (
        "u_transformer_serial",
        "serial_number",
        "cmdb_ci",
        "u_asset_serial",
        "x_1862535_s_trasnformer_serial",
        "x_1862535_s_u_transformer_serial",
    )

    def _categorize_location_sentence(text: str) -> Optional[str]:
        lowered = text.lower()
        if any(keyword in lowered for keyword in ACTUAL_LOCATION_KEYWORDS):
            return "actual"
        if any(keyword in lowered for keyword in LISTED_LOCATION_KEYWORDS):
            return "listed"
        return None

    def _clean_address_fragment(fragment: str) -> Optional[str]:
        if not fragment:
            return None
        cleaned = fragment.strip()
        cleaned = re.sub(
            r"^(?:is|was|were|currently|presently|being|observed|found|listed|recorded|located|at|in|near)\b[:\-\s]*",
            "",
            cleaned,
            flags=re.IGNORECASE,
        )
        cleaned = cleaned.strip(" ,.;:-")
        return cleaned or None

    def _extract_location_hints(short_desc: str, description: str) -> List[Dict[str, Any]]:
        text_blob = " ".join(part for part in (short_desc, description) if part)
        if not text_blob:
            return []
        # Normalize common Unicode dashes to ASCII hyphen so coordinate regex works on pasted text.
        text_blob = text_blob.replace("−", "-").replace("–", "-").replace("—", "-")
        sentences = [sentence.strip() for sentence in LOCATION_SENTENCE_SPLIT.split(text_blob) if sentence.strip()]
        hints: List[Dict[str, Any]] = []
        for sentence in sentences:
            for match in COORDINATE_RE.finditer(sentence):
                lat = match.group("lat")
                lon = match.group("lon")
                prefix = sentence[: match.start()]
                address = prefix
                for token in (" at ", " in ", " near ", " @ "):
                    idx = prefix.lower().rfind(token)
                    if idx != -1:
                        address = prefix[idx + len(token) :]
                        break
                address = _clean_address_fragment(address)
                label = _categorize_location_sentence(sentence)
                hints.append(
                    {
                        "label": label or "unknown",
                        "address": address,
                        "latitude": lat,
                        "longitude": lon,
                        "sentence": sentence.strip(),
                    }
                )
        return hints

    def _resolve_transformer_serial(record: Dict[str, Any], short_desc: str, description: str) -> Optional[str]:
        serial = pick_value(record, *SERIAL_FIELDS)
        if serial:
            return serial
        blob = f"{short_desc} {description}".strip()
        if not blob:
            return None
        match = re.search(r"(?:serial(?: number)?|sn)\s*[:#]?\s*([A-Za-z0-9\-]+)", blob, re.IGNORECASE)
        if match:
            return match.group(1)
        return None

    def _derive_transformer_fields(
        record: Dict[str, Any],
        short_desc: str,
        description: str,
        serial_hint: Optional[str],
    ) -> Dict[str, Any]:
        def pick_chain(*keys: str) -> Optional[str]:
            return pick_value(record, *keys)

        listed_address = pick_chain(
            "x_1862535_s_listed_address",
            "u_listed_address",
            "u_expected_address",
            "u_recorded_address",
            "location",
        )
        actual_address = pick_chain(
            "x_1862535_s_actual_address",
            "u_actual_address",
            "u_found_address",
            "u_corrected_address",
        )
        listed_lat = pick_chain(
            "x_1862535_s_listed_latitude",
            "u_listed_latitude",
            "u_expected_latitude",
            "latitude",
        )
        listed_lon = pick_chain(
            "x_1862535_s_listed_longitude",
            "u_listed_longitude",
            "u_expected_longitude",
            "longitude",
        )
        actual_lat = pick_chain(
            "x_1862535_s_actual_latitude",
            "u_actual_latitude",
            "u_found_latitude",
        )
        actual_lon = pick_chain(
            "x_1862535_s_actual_longitude",
            "u_actual_longitude",
            "u_found_longitude",
        )

        extracted_locations = _extract_location_hints(short_desc, description)
        for loc in extracted_locations:
            label = loc.get("label")
            if label == "listed":
                if not listed_address and loc.get("address"):
                    listed_address = loc["address"]
                if not listed_lat and loc.get("latitude"):
                    listed_lat = loc["latitude"]
                if not listed_lon and loc.get("longitude"):
                    listed_lon = loc["longitude"]
            elif label == "actual":
                if not actual_address and loc.get("address"):
                    actual_address = loc["address"]
                if not actual_lat and loc.get("latitude"):
                    actual_lat = loc["latitude"]
                if not actual_lon and loc.get("longitude"):
                    actual_lon = loc["longitude"]
        # If labels were unknown, assign remaining values based on gaps
        if not actual_address or not listed_address:
            for loc in extracted_locations:
                label = loc.get("label")
                if label != "unknown":
                    continue
                if not listed_address and loc.get("address"):
                    listed_address = loc["address"]
                elif not actual_address and loc.get("address"):
                    actual_address = loc["address"]
                if not listed_lat and loc.get("latitude"):
                    listed_lat = loc["latitude"]
                elif not actual_lat and loc.get("latitude"):
                    actual_lat = loc["latitude"]
                if not listed_lon and loc.get("longitude"):
                    listed_lon = loc["longitude"]
                elif not actual_lon and loc.get("longitude"):
                    actual_lon = loc["longitude"]

        incident_number = pick_value(record, "number", "sys_id")
        serial_value = serial_hint or pick_chain(*SERIAL_FIELDS)
        sn_fields = {
            "x_1862535_s_actual_latitude": actual_lat,
            "x_1862535_s_actual_longitude": actual_lon,
            "x_1862535_s_actual_address": actual_address,
            "x_1862535_s_listed_address": listed_address,
            "x_1862535_s_listed_latitude": listed_lat,
            "x_1862535_s_listed_longitude": listed_lon,
            "x_1862535_s_trasnformer_serial": serial_value,
        }
        return {
            "incident_number": incident_number,
            "serial": serial_value,
            "short_description": short_desc,
            "description": description,
            "listed_address": listed_address,
            "listed_latitude": listed_lat,
            "listed_longitude": listed_lon,
            "actual_address": actual_address,
            "actual_latitude": actual_lat,
            "actual_longitude": actual_lon,
            "servicenow_fields": sn_fields,
            "extracted_locations": extracted_locations,
        }

    SQL_KV_PATTERN = re.compile(r"(?P<label>[A-Za-z][\w\s/.-]{1,40})\s*[:\-]\s*(?P<value>[^\n\r]+)")
    SQL_TABLE_PATTERNS = [
        re.compile(r"table\s+(?:named\s+)?(?!name\b)([A-Za-z_][\w]*)", re.IGNORECASE),
        re.compile(r"(?:insert|add)\s+(?:a\s+new\s+record\s+)?(?:into|to)\s+(?:the\s+)?([A-Za-z_][\w]*)\s+table", re.IGNORECASE),
        re.compile(r"(?:update|delete)\s+(?:records?\s+)?(?:from|in)\s+(?:the\s+)?([A-Za-z_][\w]*)\s+table", re.IGNORECASE),
        re.compile(r"create\s+table\s+(?:if\s+not\s+exists\s+)?([A-Za-z_][\w]*)", re.IGNORECASE),
        re.compile(r"\b([A-Za-z_][\w]*)\s+table\b", re.IGNORECASE),
    ]
    SQL_NOISE_TOKENS = ("execution agent", "raw output", "highlights")
    SQL_TABLE_STOPWORDS = {
        "the",
        "a",
        "an",
        "this",
        "that",
        "these",
        "those",
        "table",
        "tables",
        "in",
        "on",
        "into",
        "to",
        "with",
        "for",
        "of",
        "mysql",
        "database",
        "db",
        "name",
    }

    def _normalize_sql_label(label: str) -> str:
        cleaned = re.sub(r"[^a-z0-9]+", " ", label.lower()).strip()
        return cleaned

    def _label_to_column(label: str) -> Optional[str]:
        normalized = _normalize_sql_label(label)
        if not normalized:
            return None
        slug = normalized.replace(" ", "_")
        slug = re.sub(r"[^a-z0-9_]", "", slug)
        return slug or None

    def _clean_sql_value(value: str) -> str:
        snippet = value.strip()
        line = snippet.splitlines()[0].strip()
        line = line.rstrip(",.; ")
        lowered = line.lower()
        for noise in SQL_NOISE_TOKENS:
            idx = lowered.find(noise)
            if idx != -1:
                line = line[:idx].rstrip(",.; ")
                break
        return line.strip()

    def _extract_sql_fields(text: str) -> Tuple[Dict[str, str], Optional[str]]:
        values: Dict[str, str] = {}
        explicit_table: Optional[str] = None
        for match in SQL_KV_PATTERN.finditer(text):
            raw_label = match.group("label")
            normalized = _normalize_sql_label(raw_label)
            if "table" in normalized:
                alias = "table"
            else:
                alias = _label_to_column(raw_label)
            if not alias:
                continue
            val = _clean_sql_value(match.group("value"))
            if not val:
                continue
            if alias == "table":
                explicit_table = re.sub(r"[^A-Za-z0-9_]", "", val)
            else:
                values[alias] = val
        return values, explicit_table

    def _extract_sql_table(text: str, explicit: Optional[str]) -> Optional[str]:
        if explicit:
            cleaned = explicit.strip(" '\"`")
            if cleaned and cleaned.lower() not in SQL_TABLE_STOPWORDS:
                return cleaned
        for regex in SQL_TABLE_PATTERNS:
            match = regex.search(text)
            if match:
                candidate = match.group(1).strip(" '\"`")
                candidate = re.sub(r"[^A-Za-z0-9_]", "", candidate)
                if candidate and candidate.lower() not in SQL_TABLE_STOPWORDS:
                    return candidate
        return None

    def _detect_sql_action(text: str, keywords: Iterable[str]) -> Optional[str]:
        lowered = text.lower()
        if "create table" in lowered:
            return "create table"
        for token in keywords:
            if token in lowered:
                return token
        return None

    def build_transformer_prompt(record: Dict[str, Any]) -> Optional[Tuple[str, Dict[str, Any]]]:
        if not isinstance(record, dict):
            return None
        short = pick_value(record, "short_description") or ""
        desc = pick_value(record, "description") or ""
        blob_sources = [
            short.lower(),
            desc.lower(),
            (pick_value(record, "company") or "").lower(),
            (pick_value(record, "assignment_group") or "").lower(),
        ]
        blob = " ".join(part for part in blob_sources if part)
        if "transformer" not in blob:
            return None
        if "fpl" not in blob and "florida power" not in blob:
            return None
        serial = _resolve_transformer_serial(record, short, desc)
        listed_addr = pick_value(
            record,
            "u_listed_address",
            "u_expected_address",
            "u_recorded_address",
            "location",
            "x_1862535_s_listed_address",
        )
        actual_addr = pick_value(
            record,
            "u_actual_address",
            "u_found_address",
            "u_corrected_address",
            "x_1862535_s_actual_address",
        )
        listed_coords = format_coordinates(
            record.get("u_listed_latitude")
            or record.get("u_expected_latitude")
            or record.get("latitude")
            or record.get("x_1862535_s_listed_latitude"),
            record.get("u_listed_longitude")
            or record.get("u_expected_longitude")
            or record.get("longitude")
            or record.get("x_1862535_s_listed_longitude"),
        )
        actual_coords = format_coordinates(
            record.get("u_actual_latitude")
            or record.get("u_found_latitude")
            or record.get("x_1862535_s_actual_latitude"),
            record.get("u_actual_longitude")
            or record.get("u_found_longitude")
            or record.get("x_1862535_s_actual_longitude"),
        )
        incident_number = pick_value(record, "number", "sys_id") or "untracked"
        structured = _derive_transformer_fields(record, short, desc, serial)
        fields_hint = json.dumps(structured.get("servicenow_fields", {}), indent=2, ensure_ascii=False)
        snapshot = json.dumps(record, indent=2, ensure_ascii=False, default=str)
        summary_lines = [
            "A ServiceNow incident for Florida Power & Light (FPL) reports a transformer location discrepancy.",
            f"Incident number: {incident_number}",
            f"Short description: {short or '—'}",
            f"Description: {desc or '—'}",
            f"Transformer serial: {serial or 'unknown'}",
            f"Listed location: {listed_addr or 'unknown'}{f' ({listed_coords})' if listed_coords else ''}",
            f"Observed location: {actual_addr or 'unknown'}{f' ({actual_coords})' if actual_coords else ''}",
        ]
        instructions = (
            "Use the Supervisor→Researcher→Synthesizer→Executor→Reviewer workflow to extract the structured facts "
            "above and verify they are FPL-specific. You must extract or infer the following GIS correction fields and "
            "send them when calling the ServiceNow create_record tool:\n"
            "- x_1862535_s_actual_latitude / x_1862535_s_actual_longitude\n"
            "- x_1862535_s_actual_address\n"
            "- x_1862535_s_listed_address\n"
            "- x_1862535_s_listed_latitude / x_1862535_s_listed_longitude\n"
            "- x_1862535_s_trasnformer_serial\n"
            "Use the derived hints above, but re-derive values from the raw text when necessary. Then open a new incident "
            "assigned to the GIS assignment group with the following defaults:\n"
            "- caller: Abraham Lincoln\n"
            "- assigned_to: Beth Anglin\n"
            "- assignment_group: GIS\n"
            "- short_description: 'Transformer location update required' (append the serial number when known)\n"
            "- description: Summarize the discrepancy, include both address/GPS pairs, and reference the original incident number.\n"
            "After creating the record, confirm the ticket number and captured fields in the final response."
        )
        template_hint = (
            "Example ServiceNow tool payload:\n"
            '{\n'
            '  "table": "incident",\n'
            '  "fields": {\n'
            '    "assignment_group": "GIS",\n'
            '    "assigned_to": "Beth Anglin",\n'
            '    "caller_id": "Abraham Lincoln",\n'
            '    "short_description": "Transformer location update required",\n'
            '    "description": "...",\n'
            '    "x_1862535_s_actual_address": "<value>",\n'
            '    "x_1862535_s_actual_latitude": "<value>",\n'
            '    "x_1862535_s_actual_longitude": "<value>",\n'
            '    "x_1862535_s_listed_address": "<value>",\n'
            '    "x_1862535_s_listed_latitude": "<value>",\n'
            '    "x_1862535_s_listed_longitude": "<value>",\n'
            '    "x_1862535_s_trasnformer_serial": "<value>"\n'
            '  }\n'
            '}'
        )
        prompt = "\n".join(
            summary_lines
            + ["", "Derived GIS correction fields:", fields_hint, "", instructions, "", template_hint, "", "Raw incident payload:", snapshot]
        )
        return prompt, structured

    def build_postgres_prompt(record: Dict[str, Any]) -> Optional[Tuple[str, Dict[str, Any]]]:
        if not isinstance(record, dict):
            return None
        short = pick_value(record, "short_description") or ""
        desc = pick_value(record, "description") or ""
        text_blob = "\n".join(part for part in (short, desc) if part).strip()
        if not text_blob:
            return None
        lowered = text_blob.lower()
        if not any(keyword in lowered for keyword in POSTGRES_CONTEXT_KEYWORDS):
            return None
        action = _detect_sql_action(text_blob, POSTGRES_ACTION_KEYWORDS)
        if not action:
            return None
        parsed_fields, explicit_table = _extract_sql_fields(text_blob)
        table_name = _extract_sql_table(text_blob, explicit_table)
        incident_number = pick_value(record, "number", "sys_id") or "untracked"
        sys_id = pick_value(record, "sys_id")
        assignment_group = pick_value(record, "assignment_group")
        assigned_to = pick_value(record, "assigned_to")
        decision_value = pick_value(record, "u_agent_execution_decision")
        snapshot = json.dumps(record, indent=2, ensure_ascii=False, default=str)
        structured = {
            "incident_number": incident_number,
            "action": action,
            "table": table_name,
            "fields": parsed_fields,
            "short_description": short,
            "description": desc,
            "sys_id": sys_id,
            "assignment_group": assignment_group,
            "assigned_to": assigned_to,
            "approval_decision": decision_value,
        }
        summary_lines = [
            f"ServiceNow incident {incident_number} requests a Postgres operation.",
            f"Action detected: {action}",
            f"Short description: {short or '—'}",
            "Description:",
            desc or "—",
        ]
        if parsed_fields:
            summary_lines.append("Field values supplied:")
            for key, value in parsed_fields.items():
                summary_lines.append(f"- {key}: {value}")
        table_note = (
            f"Table from incident text: {table_name} (use exactly, do not invent or combine column names)."
            if table_name
            else "Table not stated explicitly; do not invent one. Halt or ask for the exact table name."
        )
        instructions = (
            "Execute this task using the Postgres MCP tools:\n"
            "1. Use `postgres.execute` to run the required SQL (INSERT/UPDATE/DDL).\n"
            "2. Use `postgres.query` to verify the change (e.g., SELECT the affected row).\n"
            "3. Report tool outputs referencing the incident number.\n"
            f"{table_note}"
        )
        natural_prompt = desc or text_blob or short
        if not natural_prompt:
            natural_prompt = (
                f"Handle ServiceNow incident {incident_number} with MySQL tools. "
                "Follow the original incident description exactly."
            )
        question = natural_prompt
        return question, structured

    def build_mysql_prompt(record: Dict[str, Any]) -> Optional[Tuple[str, Dict[str, Any]]]:
        if not isinstance(record, dict):
            return None
        short = pick_value(record, "short_description") or ""
        desc = pick_value(record, "description") or ""
        text_blob = "\n".join(part for part in (short, desc) if part).strip()
        if not text_blob:
            return None
        lowered = text_blob.lower()
        if not any(keyword in lowered for keyword in MYSQL_CONTEXT_KEYWORDS):
            return None
        action = _detect_sql_action(text_blob, MYSQL_ACTION_KEYWORDS)
        if not action:
            return None
        parsed_fields, explicit_table = _extract_sql_fields(text_blob)
        table_name = _extract_sql_table(text_blob, explicit_table)
        incident_number = pick_value(record, "number", "sys_id") or "untracked"
        snapshot = json.dumps(record, indent=2, ensure_ascii=False, default=str)
        structured = {
            "incident_number": incident_number,
            "action": action,
            "table": table_name,
            "fields": parsed_fields,
            "short_description": short,
            "description": desc,
        }
        summary_lines = [
            f"ServiceNow incident {incident_number} requests a MySQL operation.",
            f"Action detected: {action}",
            f"Short description: {short or '—'}",
            "Description:",
            desc or "—",
        ]
        if parsed_fields:
            summary_lines.append("Field values supplied:")
            for key, value in parsed_fields.items():
                summary_lines.append(f"- {key}: {value}")
        table_note = (
            f"Table from incident text: {table_name} (use exactly, do not invent or combine column names)."
            if table_name
            else "Table not stated explicitly; do not invent one. Halt or ask for the exact table name."
        )
        instructions = (
            "Execute this task using the MySQL MCP tools:\n"
            "1. Use `mysql.execute` to run the required SQL (INSERT/UPDATE/DDL).\n"
            "2. Use `mysql.query` to verify the change (e.g., SELECT the affected row).\n"
            "3. Report tool outputs referencing the incident number.\n"
            f"{table_note}\n"
            "Only create a table when the incident explicitly names it; never fabricate or merge column names into a table name."
        )
        question = "\n".join(summary_lines + ["", instructions, "", "Raw incident payload:", snapshot])
        return question, structured

    def trigger_auto_run(
        question: str,
        context: Optional[Dict[str, Any]],
        client_run_id: Optional[str] = None,
        auto_trigger_label: str = "servicenow_transformer",
    ) -> str:
        import urllib.request

        url = f"http://{loopback_host}:{port}/run"
        run_client_id = client_run_id or f"auto-{uuid.uuid4().hex}"

        def worker() -> None:
            body = {
                "question": question,
                "dry_run": default_mock,
                "skip_tests": True,
                "auto_trigger": auto_trigger_label,
                "client_run_id": run_client_id,
            }
            if context:
                body["auto_context"] = context
            payload = json.dumps(body).encode("utf-8")
            req = urllib.request.Request(
                url=url,
                data=payload,
                headers={"Content-Type": "application/json"},
                method="POST",
            )
            try:
                with urllib.request.urlopen(req, timeout=30) as resp:
                    resp.read()
                print(f"[SERVER] Auto-triggered orchestrator run ({auto_trigger_label}).")
            except Exception as exc:  # noqa: BLE001
                print(f"[SERVER] Auto-run orchestrator failed: {exc}")

        threading.Thread(target=worker, daemon=True).start()
        return run_client_id

    class AgentAPI(BaseHTTPRequestHandler):
        def _admin_authorized(self) -> bool:
            if not admin_token:
                return True
            header_value = self.headers.get("X-Admin-Token") or self.headers.get("Authorization")
            if not header_value:
                return False
            token = header_value.strip()
            if token.lower().startswith("bearer "):
                token = token[7:].strip()
            try:
                return secrets.compare_digest(token, admin_token)
            except Exception:
                return False

        def _require_admin(self) -> bool:
            if self._admin_authorized():
                return True
            self._send(401, {"success": False, "error": "Admin token required"})
            return False

        def _send(self, status: int, body: Dict[str, Any]) -> None:
            payload = json.dumps(body).encode("utf-8")
            self.send_response(status)
            self.send_header("Content-Type", "application/json; charset=utf-8")
            self.send_header("Content-Length", str(len(payload)))
            self.send_header("Access-Control-Allow-Origin", "*")
            self.send_header("Access-Control-Allow-Headers", "Content-Type")
            self.send_header("Access-Control-Allow-Methods", "POST, GET, OPTIONS")
            self.end_headers()
            self.wfile.write(payload)

        def do_OPTIONS(self) -> None:  # noqa: N802
            self.send_response(204)
            self.send_header("Access-Control-Allow-Origin", "*")
            self.send_header("Access-Control-Allow-Headers", "Content-Type")
            self.send_header("Access-Control-Allow-Methods", "POST, GET, OPTIONS")
            self.end_headers()

        def do_POST(self) -> None:  # noqa: N802
            nonlocal auto_run_enabled
            if self.path != "/run":
                if self.path == "/knowledge/upload":
                    if not self._require_admin():
                        return
                    store = require_semantic_store()
                    if store is None:
                        self._send(503, {"success": False, "error": "Semantic store unavailable."})
                        return
                    length = int(self.headers.get("Content-Length", "0"))
                    raw = self.rfile.read(length) if length else b""
                    form = cgi.FieldStorage(
                        fp=io.BytesIO(raw),
                        headers=self.headers,
                        environ={"REQUEST_METHOD": "POST", "CONTENT_TYPE": self.headers.get("Content-Type", "")},
                        keep_blank_values=True,
                    )
                    file_item = form["file"] if "file" in form else None
                    if not isinstance(file_item, cgi.FieldStorage) or not getattr(file_item, "file", None):
                        self._send(400, {"success": False, "error": "Missing file field."})
                        return
                    file_bytes = file_item.file.read()
                    if not file_bytes:
                        self._send(400, {"success": False, "error": "Uploaded file is empty."})
                        return
                    filename = file_item.filename or "upload.bin"
                    title = form.getvalue("title") or filename
                    tags = parse_csv_list(form.getvalue("tags"))
                    description = form.getvalue("description") or None
                    doc_id = form.getvalue("doc_id") or None
                    metadata_raw = form.getvalue("metadata") or None
                    metadata: Optional[Dict[str, Any]] = None
                    if metadata_raw:
                        try:
                            metadata = json.loads(metadata_raw)
                        except Exception:
                            metadata = {"notes": metadata_raw}
                    uploader = form.getvalue("uploader") or self.headers.get(admin_user_header) or None
                    content_type = file_item.type or form.getvalue("content_type") or "application/octet-stream"
                    try:
                        extracted = detect_text(file_bytes, filename, content_type)
                    except TextExtractorError as exc:
                        self._send(400, {"success": False, "error": str(exc)})
                        return
                    try:
                        result = store.ingest_document(
                            text=extracted,
                            title=title,
                            source_filename=filename,
                            content_type=content_type,
                            tags=tags,
                            metadata=metadata,
                            doc_id=doc_id,
                            description=description,
                            uploader=uploader,
                            bytes_length=len(file_bytes),
                        )
                    except SemanticSearchError as exc:
                        self._send(400, {"success": False, "error": str(exc)})
                        return
                    self._send(201, {"success": True, **result})
                    return
                if self.path == "/knowledge/update":
                    if not self._require_admin():
                        return
                    store = require_semantic_store()
                    if store is None:
                        self._send(503, {"success": False, "error": "Semantic store unavailable."})
                        return
                    length = int(self.headers.get("Content-Length", "0"))
                    raw = self.rfile.read(length) if length else b"{}"
                    try:
                        payload = json.loads(raw.decode("utf-8") or "{}")
                    except json.JSONDecodeError:
                        self._send(400, {"success": False, "error": "Invalid JSON payload"})
                        return
                    doc_id = (payload.get("doc_id") or "").strip()
                    if not doc_id:
                        self._send(400, {"success": False, "error": "doc_id is required"})
                        return
                    try:
                        updated = store.update_document_metadata(
                            doc_id=doc_id,
                            title=payload.get("title"),
                            description=payload.get("description"),
                            tags=payload.get("tags"),
                            uploader=payload.get("uploader"),
                            source_filename=payload.get("source_filename"),
                            metadata=payload.get("metadata") if isinstance(payload.get("metadata"), dict) else None,
                        )
                    except SemanticSearchError as exc:
                        self._send(400, {"success": False, "error": str(exc)})
                        return
                    self._send(200, {"success": True, "doc": updated})
                    return
                if self.path == "/knowledge":
                    if not self._require_admin():
                        return
                    store = require_semantic_store()
                    if store is None:
                        self._send(503, {"success": False, "error": "Semantic store unavailable."})
                        return
                    length = int(self.headers.get("Content-Length", "0"))
                    raw = self.rfile.read(length) if length else b"{}"
                    try:
                        payload = json.loads(raw.decode("utf-8") or "{}")
                    except json.JSONDecodeError:
                        self._send(400, {"success": False, "error": "Invalid JSON payload"})
                        return
                    title = (payload.get("title") or "").strip()
                    text = payload.get("content")
                    if not isinstance(text, str) or not text.strip():
                        self._send(400, {"success": False, "error": "content string is required."})
                        return
                    source_name = (payload.get("source") or "inline").strip()
                    tags = []
                    raw_tags = payload.get("tags")
                    if isinstance(raw_tags, str):
                        tags = parse_csv_list(raw_tags)
                    elif isinstance(raw_tags, list):
                        tags = [str(item) for item in raw_tags if str(item).strip()]
                    metadata = payload.get("metadata") if isinstance(payload.get("metadata"), dict) else None
                    try:
                        result = store.ingest_document(
                            text=text,
                            title=title or source_name,
                            source_filename=source_name,
                            content_type=payload.get("content_type") or "text/plain",
                            tags=tags,
                            metadata=metadata,
                            doc_id=payload.get("doc_id"),
                            description=payload.get("description"),
                            uploader=payload.get("uploader") or self.headers.get(admin_user_header),
                        )
                    except SemanticSearchError as exc:
                        self._send(400, {"success": False, "error": str(exc)})
                        return
                    self._send(201, {"success": True, **result})
                    return
                if self.path == "/knowledge/update_content":
                    if not self._require_admin():
                        return
                    store = require_semantic_store()
                    if store is None:
                        self._send(503, {"success": False, "error": "Semantic store unavailable."})
                        return
                    length = int(self.headers.get("Content-Length", "0"))
                    raw = self.rfile.read(length) if length else b"{}"
                    try:
                        payload = json.loads(raw.decode("utf-8") or "{}")
                    except json.JSONDecodeError:
                        self._send(400, {"success": False, "error": "Invalid JSON payload"})
                        return
                    doc_id = (payload.get("doc_id") or "").strip()
                    text = payload.get("text")
                    if not doc_id or not isinstance(text, str):
                        self._send(400, {"success": False, "error": "doc_id and text are required"})
                        return
                    doc = store.get_document(doc_id)
                    if not doc:
                        self._send(404, {"success": False, "error": "Document not found"})
                        return
                    source_name = (doc.get("source_filename") or "").lower()
                    content_type = (doc.get("content_type") or "").lower()
                    if not (content_type.startswith("text/") or source_name.endswith(".txt")):
                        self._send(400, {"success": False, "error": "Editing content is only allowed for text documents."})
                        return
                    try:
                        updated = store.update_document_text(doc_id=doc_id, text=text)
                    except SemanticSearchError as exc:
                        self._send(400, {"success": False, "error": str(exc)})
                        return
                    self._send(200, {"success": True, "doc": updated})
                    return
                if self.path == "/knowledge/delete":
                    if not self._require_admin():
                        return
                    store = require_semantic_store()
                    if store is None:
                        self._send(503, {"success": False, "error": "Semantic store unavailable."})
                        return
                    length = int(self.headers.get("Content-Length", "0"))
                    raw = self.rfile.read(length) if length else b"{}"
                    try:
                        payload = json.loads(raw.decode("utf-8") or "{}")
                    except json.JSONDecodeError:
                        self._send(400, {"success": False, "error": "Invalid JSON payload"})
                        return
                    doc_id = (payload.get("doc_id") or "").strip()
                    if not doc_id:
                        self._send(400, {"success": False, "error": "doc_id is required"})
                        return
                    try:
                        store.delete_document(doc_id)
                    except SemanticSearchError as exc:
                        self._send(400, {"success": False, "error": str(exc)})
                        return
                    self._send(200, {"success": True, "doc_id": doc_id})
                    return
                if self.path == "/hooks/servicenow":
                    length = int(self.headers.get("Content-Length", "0"))
                    raw = self.rfile.read(length) if length else b"{}"
                    try:
                        payload = json.loads(raw.decode("utf-8") or "{}")
                    except json.JSONDecodeError:
                        self._send(400, {"success": False, "error": "Invalid JSON payload"})
                        return
                    ingest_servicenow_payload(payload)
                    self._send(202, {"success": True})
                    return
                if self.path == "/hooks/servicenow/create":
                    length = int(self.headers.get("Content-Length", "0"))
                    raw = self.rfile.read(length) if length else b"{}"
                    try:
                        payload = json.loads(raw.decode("utf-8") or "{}")
                    except json.JSONDecodeError:
                        self._send(400, {"success": False, "error": "Invalid JSON payload"})
                        return
                    record = payload.get("result") if isinstance(payload, dict) else payload
                    if not isinstance(record, dict):
                        self._send(400, {"success": False, "error": "Payload must be an object with incident fields"})
                        return
                    headers = sn_headers()
                    if not servicenow_instance or not headers:
                        self._send(
                            501,
                            {
                                "success": False,
                                "error": "ServiceNow credentials or instance URL missing.",
                            },
                        )
                        return
                    try:
                        resp = requests.post(
                            f"{servicenow_instance}/api/now/table/incident",
                            json=record,
                            headers={**headers, "Content-Type": "application/json"},
                            timeout=20,
                        )
                    except Exception as exc:
                        print(f"[SERVICENOW] create request failed: {exc}")
                        self._send(502, {"success": False, "error": f"ServiceNow request failed: {exc}"})
                        return
                    if resp.status_code not in (200, 201):
                        try:
                            body = resp.json()
                        except Exception:
                            body = {"error": resp.text}
                        print(
                            f"[SERVICENOW] create rejected status={resp.status_code} "
                            f"body={body}"
                        )
                        self._send(
                            resp.status_code,
                            {"success": False, "error": "ServiceNow rejected request", "body": body},
                        )
                        return
                    try:
                        data = resp.json() if resp.content else {}
                    except Exception:
                        data = {}
                    created = data.get("result") or data or {}
                    # Do NOT inject a local webhook event here to avoid duplicate incidents
                    # when ServiceNow also posts back via outbound webhooks. Rely on the
                    # real ServiceNow webhook (if configured) to trigger auto-runs.
                    self._send(201, {"success": True, "result": created})
                    return
                if self.path == "/auto-run":
                    length = int(self.headers.get("Content-Length", "0"))
                    raw = self.rfile.read(length) if length else b"{}"
                    try:
                        payload = json.loads(raw.decode("utf-8") or "{}")
                    except json.JSONDecodeError:
                        self._send(400, {"success": False, "error": "Invalid JSON payload"})
                        return
                    if "enabled" not in payload:
                        self._send(400, {"success": False, "error": "Missing 'enabled' boolean"})
                        return
                    auto_run_enabled = bool(payload.get("enabled"))
                    self._send(200, {"success": True, "enabled": auto_run_enabled})
                    return

                # Optional: simple endpoint to capture user sentiment
                if self.path == "/feedback":
                    length = int(self.headers.get("Content-Length", "0"))
                    raw = self.rfile.read(length) if length else b"{}"
                    try:
                        payload = json.loads(raw.decode("utf-8") or "{}")
                    except json.JSONDecodeError:
                        self._send(400, {"success": False, "error": "Invalid JSON payload"})
                        return
                    nonlocal thumbs_up, thumbs_down
                    vote = str(payload.get("vote", "")).lower()
                    # Optional trace id to attach a score in Langfuse; fall back to most recent
                    trace_id = payload.get("trace_id")
                    if not trace_id and recent_runs:
                        trace_id = recent_runs[-1].get("trace_id")
                    if vote == "up":
                        thumbs_up += 1
                    elif vote == "down":
                        thumbs_down += 1
                    else:
                        self._send(400, {"success": False, "error": "vote must be 'up' or 'down'"})
                        return
                    # Best-effort Langfuse score on the associated trace using long-lived sink
                    if trace_id and lf_sink.enabled and getattr(lf_sink, "_client", None):
                        try:
                            lf_sink._client.create_score(
                                trace_id=trace_id,
                                name="user_thumbs",
                                value=1 if vote == "up" else 0,
                                data_type="BOOLEAN",
                            )
                        except Exception as exc:
                            lf_sink._log(f"Failed to send Langfuse score: {exc}")
                    self._send(202, {"success": True, "thumbs_up": thumbs_up, "thumbs_down": thumbs_down})
                    return

                self.send_error(404, "Not Found")
                return

            # Run orchestrator and capture timing for observability
            start_ts = time.time()
            length = int(self.headers.get("Content-Length", "0"))
            raw = self.rfile.read(length) if length else b"{}"
            try:
                payload = json.loads(raw.decode("utf-8") or "{}")
            except json.JSONDecodeError:
                # Record failed attempt in telemetry
                duration_ms = int((time.time() - start_ts) * 1000)
                perf_history.append({"ts": start_ts, "duration_ms": duration_ms, "success": False})
                if len(perf_history) > PERF_HISTORY_MAX:
                    del perf_history[: len(perf_history) - PERF_HISTORY_MAX]
                self._send(400, {"success": False, "error": "Invalid JSON payload"})
                return

            question = payload.get("question") or None
            dry_run = bool(payload.get("dry_run", default_mock))
            skip_tests = bool(payload.get("skip_tests", True))
            auto_context = payload.get("auto_context")
            auto_trigger_label = payload.get("auto_trigger")
            client_run_id = payload.get("client_run_id")
            if isinstance(client_run_id, str):
                client_run_id = client_run_id.strip() or None
            else:
                client_run_id = None
            current_config = load_project_config(config_path_str)

            # Debug log to trace /run invocations (helps diagnose silent failures).
            context_keys = sorted(auto_context.keys()) if isinstance(auto_context, dict) else []
            question_preview = (question or "")[:160]
            print(
                "[SERVER] /run start "
                f"trigger={auto_trigger_label or '-'} "
                f"client_run_id={client_run_id or '-'} "
                f"dry_run={dry_run} skip_tests={skip_tests} "
                f"context_keys={context_keys} "
                f"question=\"{question_preview}\""
            )

            try:
                if not skip_tests:
                    run_self_tests(current_config)

                # Build orchestrator with the long-lived Langfuse sink
                last_trace: Dict[str, Optional[str]] = {"id": None}

                def cb(ev: Dict[str, Any]) -> None:
                    if ev.get("type") == "trace_started" and isinstance(ev.get("trace_id"), str):
                        last_trace["id"] = ev["trace_id"]
                    lf_sink.on_event(ev)
                    try:
                        record_live_event(ev)
                    except Exception:
                        pass

                orch = build_system(force_mock=dry_run, project_config=current_config, event_callback=cb)
                task = build_task_from_inputs(question, None, current_config)
                if auto_trigger_label:
                    task["auto_trigger"] = auto_trigger_label
                if isinstance(auto_context, dict):
                    task["auto_context"] = auto_context
                incident_memory = find_similar_incident(auto_context if isinstance(auto_context, dict) else None, question)
                if incident_memory:
                    task["incident_memory"] = incident_memory
                if client_run_id:
                    task["client_run_id"] = client_run_id
                manual_semantic = payload.get("semantic_context")
                semantic_context = None
                if isinstance(manual_semantic, dict):
                    task["semantic_context"] = manual_semantic
                else:
                    semantic_disabled = bool(payload.get("disable_semantic_search") or payload.get("semantic_search_disabled"))
                    query_text = payload.get("knowledge_query") or question
                    if (
                        query_text
                        and semantic_store is not None
                        and not semantic_disabled
                    ):
                        filters_payload = payload.get("knowledge_filters")
                        filters = filters_payload if isinstance(filters_payload, dict) else None
                        top_k_value = payload.get("knowledge_top_k")
                        try:
                            top_k = int(top_k_value)
                        except Exception:
                            top_k = None
                        try:
                            matches = semantic_store.search(query_text, top_k=top_k, filters=filters)
                        except SemanticSearchError as exc:
                            print(f"[SERVER] Semantic search failed: {exc}")
                        else:
                            if matches:
                                semantic_context = {
                                    "query": query_text,
                                    "results": matches,
                                    "top_k": top_k or semantic_store.default_top_k,
                                }
                                if filters:
                                    semantic_context["filters"] = filters
                                task["semantic_context"] = semantic_context
                shared_state = orch.run(task)
                if auto_trigger_label:
                    shared_state["auto_trigger"] = auto_trigger_label
                if isinstance(auto_context, dict):
                    shared_state["auto_context"] = auto_context
                if client_run_id:
                    shared_state["client_run_id"] = client_run_id
                if webhook_events:
                    shared_state["_webhook_events"] = prepare_webhook_view(50)
                memory_saved = persist_incident_memory(shared_state)
                if memory_saved:
                    shared_state["incident_memory_saved"] = memory_saved
                # Success response
                duration_ms = int((time.time() - start_ts) * 1000)
                perf_history.append({"ts": start_ts, "duration_ms": duration_ms, "success": True})
                if len(perf_history) > PERF_HISTORY_MAX:
                    del perf_history[: len(perf_history) - PERF_HISTORY_MAX]
                # Expose a sanitized shared_state without private/internal keys (e.g. functions)
                export_state = {k: v for k, v in shared_state.items() if not str(k).startswith("_")}
                try:
                    view_state = json.loads(json.dumps(export_state, default=str))
                except Exception:
                    view_state = None
                events_log = shared_state.get("_events", [])
                if isinstance(events_log, list):
                    try:
                        events_view = json.loads(json.dumps(events_log, default=str))
                    except Exception:
                        events_view = []
                else:
                    events_view = []
                self._send(
                    200,
                    {
                        "success": True,
                        "events": shared_state.get("_events", []),
                        "shared_state": export_state,
                        "metrics": {"duration_ms": duration_ms},
                        "trace_id": last_trace.get("id"),
                    },
                )
                # Best-effort flush of Langfuse client
                try:
                    client = getattr(lf_sink, "_client", None)
                    if client is not None:
                        flush = getattr(client, "flush", None)
                        if callable(flush):
                            flush()
                except Exception:
                    pass
                # Track recent runs (success)
                context_entry = None
                if isinstance(auto_context, dict):
                    try:
                        context_entry = json.loads(json.dumps(auto_context, default=str))
                    except Exception:
                        context_entry = None
                semantic_entry = None
                semantic_payload = task.get("semantic_context")
                if isinstance(semantic_payload, dict):
                    try:
                        semantic_entry = json.loads(json.dumps(semantic_payload, default=str))
                    except Exception:
                        semantic_entry = None
                recent_runs.append({
                    "ts": start_ts,
                    "duration_ms": duration_ms,
                    "success": True,
                    "trace_id": last_trace.get("id"),
                    "client_run_id": client_run_id,
                    "trigger": auto_trigger_label,
                    "auto_context": context_entry,
                     "semantic_context": semantic_entry,
                    "shared_state": view_state,
                    "events": events_view,
                })
                if len(recent_runs) > 25:
                    del recent_runs[: len(recent_runs) - 25]
            except Exception as exc:  # noqa: BLE001
                duration_ms = int((time.time() - start_ts) * 1000)
                perf_history.append({"ts": start_ts, "duration_ms": duration_ms, "success": False})
                if len(perf_history) > PERF_HISTORY_MAX:
                    del perf_history[: len(perf_history) - PERF_HISTORY_MAX]
                print(
                    "[SERVER] /run failed "
                    f"trigger={auto_trigger_label or '-'} "
                    f"client_run_id={client_run_id or '-'} "
                    f"error={exc}"
                )
                try:
                    traceback.print_exc()
                except Exception:
                    pass
                # Track recent runs (failure)
                context_entry = None
                if isinstance(auto_context, dict):
                    try:
                        context_entry = json.loads(json.dumps(auto_context, default=str))
                    except Exception:
                        context_entry = None
                semantic_entry = None
                semantic_payload = task.get("semantic_context")
                if isinstance(semantic_payload, dict):
                    try:
                        semantic_entry = json.loads(json.dumps(semantic_payload, default=str))
                    except Exception:
                        semantic_entry = None
                recent_runs.append({
                    "ts": start_ts,
                    "duration_ms": duration_ms,
                    "success": False,
                    "trace_id": None,
                    "client_run_id": client_run_id,
                    "trigger": auto_trigger_label,
                    "auto_context": context_entry,
                    "semantic_context": semantic_entry,
                })
                if len(recent_runs) > 25:
                    del recent_runs[: len(recent_runs) - 25]
                self._send(500, {"success": False, "error": str(exc)})

        def do_GET(self) -> None:  # noqa: N802
            if self.path.startswith("/knowledge"):
                import urllib.parse

                if not self._require_admin():
                    return
                store = require_semantic_store()
                if store is None:
                    self._send(503, {"success": False, "error": "Semantic store unavailable."})
                    return
                parsed = urllib.parse.urlparse(self.path)
                params = urllib.parse.parse_qs(parsed.query or "")
                query = (params.get("q") or [""])[0].strip()
                top_k_param = (params.get("k") or [""])[0].strip()
                top_k = None
                if top_k_param:
                    try:
                        top_k = int(top_k_param)
                    except Exception:
                        top_k = None
                if parsed.path == "/knowledge":
                    if query:
                        filters: Dict[str, Any] = {}
                        tags = []
                        if params.get("tags"):
                            for raw in params.get("tags", []):
                                tags.extend(parse_csv_list(raw))
                        if tags:
                            filters["tags"] = tags
                        doc_ids = []
                        if params.get("doc_id"):
                            doc_ids.extend(params.get("doc_id", []))
                        if params.get("doc_ids"):
                            doc_ids.extend(params.get("doc_ids", []))
                        doc_ids = [doc for doc in doc_ids if doc.strip()]
                        if doc_ids:
                            filters["doc_ids"] = doc_ids
                        content_types = []
                        for raw in params.get("content_type", []):
                            content_types.extend(parse_csv_list(raw))
                        if content_types:
                            filters["content_types"] = content_types
                        try:
                            matches = store.search(query, top_k=top_k, filters=filters or None)
                        except SemanticSearchError as exc:
                            self._send(500, {"success": False, "error": str(exc)})
                            return
                        response = {
                            "success": True,
                            "query": query,
                            "matches": matches,
                        }
                        if filters:
                            response["filters"] = filters
                        self._send(200, response)
                        return
                    doc_id = (params.get("doc_id") or [""])[0].strip()
                    if doc_id:
                        doc = store.get_document(doc_id)
                        if not doc:
                            self._send(404, {"success": False, "error": "Document not found"})
                            return
                        self._send(200, {"success": True, "doc": doc})
                        return
                    self._send(200, {"success": True, "documents": store.list_documents(), "stats": store.stats()})
                    return
                if parsed.path == "/knowledge/content":
                    doc_id = (params.get("doc_id") or [""])[0].strip()
                    if not doc_id:
                        self._send(400, {"success": False, "error": "doc_id is required"})
                        return
                    try:
                        text = store.get_document_text(doc_id)
                    except SemanticSearchError as exc:
                        self._send(400, {"success": False, "error": str(exc)})
                        return
                    self._send(200, {"success": True, "doc_id": doc_id, "text": text})
                    return
            if self.path.startswith("/events/live"):
                import urllib.parse

                parsed = urllib.parse.urlparse(self.path)
                params = urllib.parse.parse_qs(parsed.query)
                try:
                    cursor = int(params.get("since", ["0"])[0])
                    if cursor < 0:
                        cursor = 0
                except Exception:
                    cursor = 0
                trace_filter = (params.get("trace") or [""])[0].strip() or None
                client_filter = (params.get("client") or [""])[0].strip() or None
                events_slice, next_cursor = fetch_live_events(cursor, trace_filter, client_filter)
                self._send(200, {"success": True, "events": events_slice, "cursor": next_cursor})
                return
            if self.path == "/auto-run":
                self._send(200, {"success": True, "enabled": auto_run_enabled})
                return
            if self.path == "/hooks/servicenow":
                self._send(200, {"success": True, "events": prepare_webhook_view(200)})
                return
            if self.path.startswith("/auto-resolution-stats"):
                import urllib.parse

                parsed = urllib.parse.urlparse(self.path)
                params = urllib.parse.parse_qs(parsed.query or "")
                days_param = (params.get("days") or [""])[0].strip()
                history_days = 14
                if days_param:
                    try:
                        history_days = max(1, min(180, int(days_param)))
                    except Exception:
                        history_days = 14
                stats = compute_auto_resolution_stats(history_days=history_days)
                self._send(200, {"success": True, **stats})
                return
            if self.path == "/metrics":
                # Aggregate recent performance data
                total = len(perf_history)
                if total:
                    avg_ms = sum(entry["duration_ms"] for entry in perf_history) / total
                    success = sum(1 for entry in perf_history if entry.get("success"))
                    success_rate = success / total
                else:
                    avg_ms = 0.0
                    success_rate = 0.0
                payload = {
                    "success": True,
                    "requests": total,
                    "speed_ms_avg": int(avg_ms),
                    "success_rate": success_rate,
                    "user_sentiment": {"thumbs_up": thumbs_up, "thumbs_down": thumbs_down},
                }
                self._send(200, payload)
                return
            if self.path.startswith("/speed"):
                target = f"{speed_api_base}{self.path}"
                try:
                    resp = requests.get(target, timeout=10)
                except Exception as exc:
                    self._send(502, {"success": False, "error": f"Speed service unreachable: {exc}"})
                    return
                try:
                    body = resp.json()
                except Exception:
                    body = resp.text
                if resp.status_code != 200:
                    self._send(resp.status_code, {"success": False, "error": "Speed service error", "body": body})
                    return
                if isinstance(body, dict):
                    self._send(200, body)
                else:
                    self._send(200, {"success": True, "data": body})
                return
            if self.path == "/recent":
                base = (os.getenv("LANGFUSE_BASE_URL") or os.getenv("LANGFUSE_HOST") or "").rstrip("/")
                # Only use explicit project ID for project-scoped links.
                # Do NOT fall back to keys to avoid leaking credentials in URLs.
                project_id = os.getenv("LANGFUSE_PROJECT_ID") or ""
                url_tmpl = os.getenv("LANGFUSE_TRACE_URL_TEMPLATE") or ""
                last = recent_runs[-10:]
                for_view: List[Dict[str, Any]] = []
                for entry in last:
                    link = None
                    if base and entry.get("trace_id"):
                        # Build link with optional template; fall back to common routes
                        tr_id = entry["trace_id"]
                        if url_tmpl:
                            try:
                                link = url_tmpl.format(trace_id=tr_id, project_id=project_id, base=base)
                            except Exception:
                                link = None
                        if not link:
                            # Use project-scoped route if project id is known
                            if project_id:
                                link = f"{base}/project/{project_id}/traces/{tr_id}"
                            else:
                                # Try plural route first (common), then singular as alternates
                                link = f"{base}/traces/{tr_id}"
                        # Provide alternates to help in case deployment paths vary
                        alt_links = []
                        if project_id:
                            alt_links.append(f"{base}/project/{project_id}/traces/{tr_id}")
                        alt_links.extend([f"{base}/traces/{tr_id}", f"{base}/trace/{tr_id}"])
                    context_entry = entry.get("auto_context") or entry.get("context")
                    payload_entry: Dict[str, Any] = {
                        "ts": entry.get("ts"),
                        "duration_ms": entry.get("duration_ms"),
                        "success": entry.get("success"),
                        "trace_id": entry.get("trace_id"),
                        "client_run_id": entry.get("client_run_id"),
                        "link": link,
                        "alt_links": alt_links if base and entry.get("trace_id") else [],
                        "trigger": entry.get("trigger"),
                        "context": context_entry,
                    }
                    if entry.get("shared_state") is not None:
                        payload_entry["shared_state"] = entry.get("shared_state")
                    if entry.get("events"):
                        payload_entry["events"] = entry.get("events")
                    if entry.get("semantic_context") is not None:
                        payload_entry["semantic_context"] = entry.get("semantic_context")
                    for_view.append(payload_entry)
                self._send(200, {"success": True, "runs": for_view})
                return
            self.send_error(404, "Not Found")

        def log_message(self, fmt: str, *args: Any) -> None:  # noqa: N802
            print(f"[SERVER] {self.address_string()} {self.command} {self.path} -> {fmt % args}")

    server = ThreadingHTTPServer((host, port), AgentAPI)
    print(f"[SERVER] API listening on http://{host}:{port}/run (mock default={default_mock})")
    print(f"[SERVER] Project configuration: {project_config.name}")
    print("[SERVER] Press Ctrl+C to stop.")
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        print("\n[SERVER] Shutting down…")
    finally:
        server.server_close()


def prewarm_model(host: Optional[str], model: Optional[str]) -> bool:
    """Ping the configured LLM backend so it is ready before real work."""
    client = QwenClient(host=host, model=model, request_timeout=90.0, max_retries=3)
    system_prompt = "You are a readiness probe. Confirm the model is loaded."
    user_prompt = "Reply with a short acknowledgment that you are ready."

    if client.mode == "mock":
        print("[PREWARM] Running in mock mode; no external model to warm up.")
        return False

    if client.mode == "azure":
        print("[PREWARM] Warming up Azure OpenAI deployment…")
    elif client.mode == "ollama":
        print("[PREWARM] Warming up Ollama…")

    try:
        reply = client.call(system_prompt, user_prompt, schema_hint=None)
        snippet = reply.strip().splitlines()[0] if reply else "(empty response)"
        print(f"[PREWARM] LLM responded: {snippet}")
        return True
    except Exception as exc:  # noqa: BLE001
        print(f"[PREWARM] Warm-up failed: {exc}")
        return False


def main():
    parser = argparse.ArgumentParser(description="Orchestrator + DAG for Qwen (Azure OpenAI, Ollama, or mock)")
    parser.add_argument("--dry-run", action="store_true", help="Force mock mode (no external LLM calls)")
    parser.add_argument("--question", type=str, help="Ask the agents to answer this free-form question")
    parser.add_argument("--task-json", type=str, help="Path to JSON file describing the task payload")
    parser.add_argument("--skip-tests", action="store_true", help="Skip built-in mock self-tests")
    parser.add_argument("--config", type=str, help="Path to project configuration JSON")
    parser.add_argument("--server", action="store_true", help="Launch JSON API server for the frontend")
    parser.add_argument("--prewarm", action="store_true", help="Send a warm-up request to the active LLM backend and exit")
    parser.add_argument("--host", default="127.0.0.1", help="Server host (default 127.0.0.1)")
    parser.add_argument("--port", type=int, default=8009, help="Server port (default 8009)")

    args = parser.parse_args()

    project_config = load_project_config(args.config)

    if args.prewarm:
        ok = prewarm_model(os.getenv("OLLAMA_HOST"), os.getenv("QWEN_MODEL"))
        raise SystemExit(0 if ok else 1)

    if args.server:
        run_server(host=args.host, port=args.port, default_mock=args.dry_run, config_path=args.config)
        return

    if not args.skip_tests:
        run_self_tests(project_config)

    orch = build_system(force_mock=args.dry_run, project_config=project_config)
    task = build_task_from_inputs(args.question, args.task_json, project_config)

    if args.question:
        print(f"\n[INFO] Running orchestrator for user question: {args.question}\n")
    elif args.task_json:
        print(f"\n[INFO] Running orchestrator with task loaded from {args.task_json}\n")
    if project_config.name:
        print(f"[INFO] Project configuration: {project_config.name}")

    final_state = orch.run(task)
    events = final_state.get("_events", [])

    print("\n================= FINAL STATE =================")
    printable = {k: v for k, v in final_state.items() if k != "_events"}
    print(json.dumps(printable, indent=2))
    if events:
        print(f"\n[INFO] Captured {len(events)} agent events. Launch --server and the frontend to visualize.")


if __name__ == "__main__":
    main()
