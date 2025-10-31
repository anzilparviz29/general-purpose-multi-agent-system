"""
General-Purpose Multi‑Agent System (Orchestrator + DAG) for Qwen (Ollama‑ready)
-------------------------------------------------------------------------------
Single-file, dependency-light reference implementation. Now resilient to a missing
or unreachable Ollama service by falling back to a deterministic **mock** mode.

What you get:
- **Ollama client** for qwen2.5:7b with health‑check and retries
- **Automatic fallback** to mock outputs when Ollama is down (or use --dry-run)
- Five agents: Planner, Researcher, Synthesizer, Executor, Reviewer
- Orchestrator running a small **DAG** with branching & halting
- Strict **JSON I/O contracts** per agent + validation
- Shared state + per-agent scratch memory
- Circuit breaker (max steps) and structured logging
- **Self-tests** you can run without Ollama

How to use:
1) (Optional real LLM) Start Ollama and pull a model:
   - `ollama serve`
   - `ollama pull qwen2.5:7b`
2) Run the demo (auto-fallback if Ollama is unreachable):
   - `python orchestrator_dag_qwen3.py`
3) Force dry run (mock only):
   - `python orchestrator_dag_qwen3.py --dry-run`
   - or `export DRY_RUN=1`

Config via env:
- `OLLAMA_HOST` (default `http://127.0.0.1:11434`)
- `QWEN_MODEL`  (default `qwen2.5:7b`)
- `DRY_RUN=1`   (force mock mode)
"""
from __future__ import annotations

import argparse
import json
import os
import time
from dataclasses import dataclass, field
from typing import Any, Callable, Dict, List, Optional, Tuple

# -----------------------------
# Utilities
# -----------------------------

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
# Qwen Client (Ollama with safe fallback to mock)
# -----------------------------

class QwenClient:
    """Ollama-backed client for Qwen models with auto-fallback to mock.

    Modes:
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
        # Decide mode
        self.mode = "mock" if (force_mock or os.getenv("DRY_RUN") == "1") else "ollama"
        if self.mode == "ollama" and not self._ollama_healthy():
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

    def _ollama_chat(self, system_prompt: str, user_prompt: str, require_json: bool) -> str:
        import urllib.request
        payload = {
            "model": self.model,
            "messages": [
                {"role": "system", "content": system_prompt},
                {"role": "user", "content": user_prompt},
            ],
            **({"format": "json"} if require_json else {}),
            "options": {"temperature": self.temperature},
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

    def _mock_json(self, system_prompt: str, schema_hint: Optional[Dict[str, Any]]) -> str:
        # Heuristic by role keyword in system prompt
        if schema_hint:
            if "Planner" in system_prompt:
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
            if "Researcher" in system_prompt:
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
            if "Synthesizer" in system_prompt:
                out = {
                    "draft": "Solution: Orchestrator drives a DAG (Planner→Researcher→Synthesizer→Executor→Reviewer).",
                    "sections": [
                        {"title": "Architecture", "content": "Agents, DAG engine, shared state, budgets."},
                        {"title": "Schemas", "content": "Strict JSON contracts; validation."},
                    ]
                }
                return json.dumps(out)
            if "Executor" in system_prompt:
                out = {
                    "actions": [
                        {"tool": "echo", "args": {"message": "Dry-run executor"}, "status": "ok"}
                    ],
                    "artifacts": []
                }
                return json.dumps(out)
            if "Reviewer" in system_prompt:
                out = {
                    "approved": True,
                    "issues": [],
                    "final": "DONE: Plan coherent; ready to deliver initial draft."
                }
                return json.dumps(out)
        return "{}"

    # -------- public API --------
    def call(self, system_prompt: str, user_prompt: str, schema_hint: Optional[Dict[str, Any]] = None) -> str:
        require_json = schema_hint is not None
        if self.mode == "mock":
            return self._mock_json(system_prompt, schema_hint)
        try:
            return self._ollama_chat(system_prompt, user_prompt, require_json)
        except RuntimeError as err:
            err_msg = str(err).lower()
            if any(keyword in err_msg for keyword in ("timed out", "connection refused", "connection reset")):
                print(f"[WARN] Ollama call failed permanently ({err}); switching to mock mode.")
                self.mode = "mock"
                return self._mock_json(system_prompt, schema_hint)
            raise


# -----------------------------
# Agent Base + Concrete Agents
# -----------------------------

@dataclass
class AgentIO:
    schema: Dict[str, Any]
    temperature: float


class Agent:
    name: str
    system_prompt: str
    io: AgentIO

    def __init__(self, name: str, system_prompt: str, io: AgentIO, client: QwenClient):
        self.name = name
        self.system_prompt = (
            "Output ONLY valid JSON that matches the schema. "
            + system_prompt
        )
        self.io = io
        self.client = client
        self.scratch: List[Dict[str, Any]] = []

    def act(self, task: Dict[str, Any], shared_state: Dict[str, Any]) -> Dict[str, Any]:
        user_prompt = json.dumps({
            "task": task,
            "shared_state": shared_state,
            "instructions": f"Perform the {self.name} role and output JSON matching the schema.",
            "schema": self.io.schema,
        }, indent=2)
        raw = self.client.call(self.system_prompt, user_prompt, schema_hint=self.io.schema)
        try:
            data = json.loads(raw)
            validate_json_schema(data, self.io.schema)
        except Exception as e:
            raise JSONSchemaError(f"{self.name} produced invalid JSON: {e}\nRaw: {raw}")
        self.scratch.append(data)
        return data


# -----------------------------
# Agent Schemas
# -----------------------------

PLANNER_SCHEMA = {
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
        "actions": {"type": "array"},
        "artifacts": {"type": "array"},
    },
    "required": ["actions"],
}

REVIEWER_SCHEMA = {
    "type": "object",
    "properties": {
        "approved": {"type": "boolean"},
        "issues": {"type": "array"},
        "final": {"type": "string"},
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
        if self.name == "Planner":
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
        max_steps: int = 20,
        event_callback: Optional[Callable[[Dict[str, Any]], None]] = None,
    ):
        self.nodes = nodes
        self.start = start
        self.max_steps = max_steps
        self.event_callback = event_callback

    def run(self, task: Dict[str, Any]) -> Dict[str, Any]:
        shared_state: Dict[str, Any] = {"trace_id": f"tr_{int(time.time())}"}
        events: List[Dict[str, Any]] = shared_state.setdefault("_events", [])

        def emit(event_type: str, **data: Any) -> None:
            event = {"type": event_type, "timestamp": time.time(), **data}
            events.append(event)
            if self.event_callback:
                self.event_callback(event)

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

def build_system(force_mock: bool = False) -> Orchestrator:
    # Per-role temperatures (you can wire these into Qwen params)
    temps = {
        "Planner": 0.2,
        "Researcher": 0.7,
        "Synthesizer": 0.6,
        "Executor": 0.3,
        "Reviewer": 0.2,
    }

    def client_for(role: str) -> QwenClient:
        return QwenClient(temperature=temps[role], force_mock=force_mock)

    planner = Agent(
        name="Planner",
        system_prompt=(
            "You are the Planner. Break the problem into steps, assign owners "
            "(Researcher/Synthesizer/Executor/Reviewer). Decide if research is needed."
        ),
        io=AgentIO(schema=PLANNER_SCHEMA, temperature=temps["Planner"]),
        client=client_for("Planner"),
    )

    researcher = Agent(
        name="Researcher",
        system_prompt=(
            "You are the Researcher. Gather concise facts with citations. "
            "Output JSON with findings[] and citations[]."
        ),
        io=AgentIO(schema=RESEARCHER_SCHEMA, temperature=temps["Researcher"]),
        client=client_for("Researcher"),
    )

    synthesizer = Agent(
        name="Synthesizer",
        system_prompt=(
            "You are the Synthesizer. Merge plan & findings into a coherent draft with sections."
        ),
        io=AgentIO(schema=SYNTHESIZER_SCHEMA, temperature=temps["Synthesizer"]),
        client=client_for("Synthesizer"),
    )

    executor = Agent(
        name="Executor",
        system_prompt=(
            "You are the Executor. Decide minimal actions to realize the plan using available tools."
        ),
        io=AgentIO(schema=EXECUTOR_SCHEMA, temperature=temps["Executor"]),
        client=client_for("Executor"),
    )

    reviewer = Agent(
        name="Reviewer",
        system_prompt=(
            "You are the Reviewer. Check correctness, policy, and quality. "
            "If acceptable, set approved=true and include final. Else, approved=false and list issues."
        ),
        io=AgentIO(schema=REVIEWER_SCHEMA, temperature=temps["Reviewer"]),
        client=client_for("Reviewer"),
    )

    nodes = {
        "Planner": DAGNode(
            name="Planner",
            agent=planner,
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
                "rework": Transition(lambda task, state: "Synthesizer"),
                "*": Transition("DONE"),
            },
        ),
    }

    orch = Orchestrator(nodes=nodes, start="Planner", max_steps=12)
    return orch


# -----------------------------
# Self-tests & Demo
# -----------------------------

def run_self_tests() -> None:
    """Basic test cases that run even without Ollama.
    These are not exhaustive, but ensure the orchestrator completes and schemas hold.
    """
    print("\n[TEST] Running self-tests (mock mode)…")
    orch = build_system(force_mock=True)

    demo_task = {
        "title": "Self-test: orchestrator flow",
        "requirements": [
            "Five roles: Planner, Researcher, Synthesizer, Executor, Reviewer",
            "Strict JSON contracts",
            "Works without real API calls",
        ],
        "acceptance": [
            "Orchestrator reaches DONE",
            "Reviewer approves or requests rework",
        ],
        "budgets": {"max_steps": 12, "token_limit": 16000},
    }

    state = orch.run(demo_task)

    # --- assertions ---
    assert "Planner_output" in state, "Planner output missing"
    assert "Researcher_output" in state, "Researcher output missing"
    assert "Synthesizer_output" in state, "Synthesizer output missing"
    assert "Executor_output" in state, "Executor output missing"
    assert "Reviewer_output" in state, "Reviewer output missing"

    reviewer = state["Reviewer_output"]
    assert isinstance(reviewer.get("approved"), bool), "Reviewer approved must be boolean"

    print("[TEST] All self-tests passed.\n")


def build_task_from_inputs(question: Optional[str], task_json_path: Optional[str]) -> Dict[str, Any]:
    """Return the task payload based on CLI inputs."""
    if task_json_path:
        with open(task_json_path, "r", encoding="utf-8") as fh:
            task = json.load(fh)
        if not isinstance(task, dict):
            raise ValueError(f"Task JSON at {task_json_path} must define a top-level object.")
        return task

    base_task = {
        "title": "Build a general-purpose multi-agent starter (orchestrator + DAG)",
        "requirements": [
            "Five roles: Planner, Researcher, Synthesizer, Executor, Reviewer",
            "Strict JSON contracts",
            "Runs with Ollama or falls back to mock",
        ],
        "acceptance": [
            "Orchestrator reaches DONE",
            "Reviewer approves or requests rework",
        ],
        "budgets": {"max_steps": 12, "token_limit": 16000},
    }

    if question:
        base_task["title"] = f"Answer user question"
        base_task["question"] = question
        base_task["requirements"] = [
            "Address the user's question directly and clearly.",
            "Use Planner/Researcher/Synthesizer/Executor/Reviewer roles.",
            "Cite sources when research is required.",
        ]
        base_task["acceptance"] = [
            "Final response answers the question and cites sources if claims need support.",
            "Reviewer approves or requests rework.",
        ]
    return base_task


def run_server(host: str, port: int, default_mock: bool) -> None:
    """Expose a simple JSON API that the Next.js frontend can consume."""
    from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer

    class AgentAPI(BaseHTTPRequestHandler):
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
            if self.path != "/run":
                self.send_error(404, "Not Found")
                return

            length = int(self.headers.get("Content-Length", "0"))
            raw = self.rfile.read(length) if length else b"{}"
            try:
                payload = json.loads(raw.decode("utf-8") or "{}")
            except json.JSONDecodeError:
                self._send(400, {"success": False, "error": "Invalid JSON payload"})
                return

            question = payload.get("question") or None
            dry_run = bool(payload.get("dry_run", default_mock))
            skip_tests = bool(payload.get("skip_tests", True))

            try:
                if not skip_tests:
                    run_self_tests()

                orch = build_system(force_mock=dry_run)
                task = build_task_from_inputs(question, None)
                shared_state = orch.run(task)
                self._send(
                    200,
                    {
                        "success": True,
                        "events": shared_state.get("_events", []),
                        "shared_state": shared_state,
                    },
                )
            except Exception as exc:  # noqa: BLE001
                self._send(500, {"success": False, "error": str(exc)})

        def log_message(self, fmt: str, *args: Any) -> None:  # noqa: N802
            print(f"[SERVER] {self.address_string()} {self.command} {self.path} -> {fmt % args}")

    server = ThreadingHTTPServer((host, port), AgentAPI)
    print(f"[SERVER] API listening on http://{host}:{port}/run (mock default={default_mock})")
    print("[SERVER] Press Ctrl+C to stop.")
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        print("\n[SERVER] Shutting down…")
    finally:
        server.server_close()


def prewarm_ollama(host: Optional[str], model: Optional[str]) -> bool:
    """Ping the Ollama model so it loads into memory before real work."""
    print("[PREWARM] Warming up Ollama…")
    client = QwenClient(host=host, model=model, request_timeout=90.0, max_retries=3)
    if client.mode != "ollama":
        print("[PREWARM] Ollama not reachable (client fell back to mock mode).")
        return False

    system_prompt = "You are a readiness probe. Confirm the model is loaded."
    user_prompt = "Reply with a short acknowledgment that you are ready."

    try:
        reply = client._ollama_chat(system_prompt, user_prompt, require_json=False)  # noqa: SLF001
        snippet = reply.strip().splitlines()[0] if reply else "(empty response)"
        print(f"[PREWARM] Ollama responded: {snippet}")
        return True
    except Exception as exc:  # noqa: BLE001
        print(f"[PREWARM] Warm-up failed: {exc}")
        return False


def main():
    parser = argparse.ArgumentParser(description="Orchestrator + DAG for Qwen (Ollama or mock)")
    parser.add_argument("--dry-run", action="store_true", help="Force mock mode (no Ollama calls)")
    parser.add_argument("--question", type=str, help="Ask the agents to answer this free-form question")
    parser.add_argument("--task-json", type=str, help="Path to JSON file describing the task payload")
    parser.add_argument("--skip-tests", action="store_true", help="Skip built-in mock self-tests")
    parser.add_argument("--server", action="store_true", help="Launch JSON API server for the frontend")
    parser.add_argument("--prewarm", action="store_true", help="Send a warm-up request to Ollama and exit")
    parser.add_argument("--host", default="127.0.0.1", help="Server host (default 127.0.0.1)")
    parser.add_argument("--port", type=int, default=8000, help="Server port (default 8000)")

    args = parser.parse_args()

    if args.prewarm:
        ok = prewarm_ollama(os.getenv("OLLAMA_HOST"), os.getenv("QWEN_MODEL"))
        raise SystemExit(0 if ok else 1)

    if args.server:
        run_server(host=args.host, port=args.port, default_mock=args.dry_run)
        return

    if not args.skip_tests:
        run_self_tests()

    orch = build_system(force_mock=args.dry_run)
    task = build_task_from_inputs(args.question, args.task_json)

    if args.question:
        print(f"\n[INFO] Running orchestrator for user question: {args.question}\n")
    elif args.task_json:
        print(f"\n[INFO] Running orchestrator with task loaded from {args.task_json}\n")

    final_state = orch.run(task)
    events = final_state.get("_events", [])

    print("\n================= FINAL STATE =================")
    printable = {k: v for k, v in final_state.items() if k != "_events"}
    print(json.dumps(printable, indent=2))
    if events:
        print(f"\n[INFO] Captured {len(events)} agent events. Launch --server and the frontend to visualize.")


if __name__ == "__main__":
    main()
