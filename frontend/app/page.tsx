"use client";

import { useMemo, useState } from "react";

type AgentEvent = {
  type: string;
  timestamp: number;
  node?: string;
  outcome?: string;
  output?: Record<string, unknown>;
  step?: number;
};

type RunResponse = {
  success: boolean;
  events?: AgentEvent[];
  shared_state?: Record<string, unknown>;
  error?: string;
};

const API_BASE =
  process.env.NEXT_PUBLIC_API_BASE?.replace(/\/$/, "") || "http://127.0.0.1:8000";

export default function Home() {
  const [question, setQuestion] = useState("");
  const [dryRun, setDryRun] = useState(true);
  const [skipTests, setSkipTests] = useState(true);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [events, setEvents] = useState<AgentEvent[]>([]);
  const [sharedState, setSharedState] = useState<Record<string, unknown> | null>(
    null
  );

  const nodeEvents = useMemo(
    () => events.filter((event) => event.type === "node_completed"),
    [events]
  );

  const reviewerSummary = useMemo(() => {
    if (!sharedState) return null;
    const reviewer = sharedState["Reviewer_output"] as
      | {
          approved?: boolean;
          final?: string;
        }
      | undefined;
    if (!reviewer) return null;
    return reviewer;
  }, [sharedState]);

  const executorOutput = useMemo(() => {
    if (!sharedState) return null;
    const executor = sharedState["Executor_output"] as
      | {
          response?: string;
          actions?: unknown;
          artifacts?: unknown;
          sources?: unknown;
        }
      | undefined;
    if (!executor || typeof executor !== "object") return null;

    const toList = (value: unknown) =>
      Array.isArray(value)
        ? value.filter((item) => item && typeof item === "object")
        : [];

    const cleanResponse =
      typeof executor.response === "string" && executor.response.trim().length > 0
        ? executor.response.trim()
        : null;

    const sources =
      Array.isArray(executor.sources)
        ? executor.sources
            .map((item) => {
              if (typeof item === "string" && item.trim().length > 0) {
                return { label: item.trim(), href: null as string | null };
              }
              if (item && typeof item === "object") {
                const label =
                  (typeof (item as { title?: unknown }).title === "string" &&
                    (item as { title?: string }).title?.trim()) ||
                  (typeof (item as { name?: unknown }).name === "string" &&
                    (item as { name?: string }).name?.trim()) ||
                  null;
                const href =
                  (typeof (item as { url?: unknown }).url === "string" &&
                    (item as { url?: string }).url?.trim()) ||
                  (typeof (item as { href?: unknown }).href === "string" &&
                    (item as { href?: string }).href?.trim()) ||
                  null;
                if (label || href) {
                  return { label: label || href, href };
                }
              }
              return null;
            })
            .filter((entry): entry is { label: string; href: string | null } => !!entry)
        : [];

    return {
      response: cleanResponse,
      actions: toList(executor.actions) as Array<Record<string, unknown>>,
      artifacts: toList(executor.artifacts) as Array<Record<string, unknown>>,
      sources
    };
  }, [sharedState]);

  async function runOrchestrator() {
    setLoading(true);
    setError(null);
    setEvents([]);
    setSharedState(null);
    try {
      const response = await fetch(`${API_BASE}/run`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          question: question.trim() || null,
          dry_run: dryRun,
          skip_tests: skipTests
        })
      });
      const payload = (await response.json()) as RunResponse;
      if (!response.ok || payload.success === false) {
        throw new Error(payload.error || "Request failed");
      }
      setEvents(payload.events ?? []);
      setSharedState(payload.shared_state ?? null);
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Unexpected error running orchestrator";
      setError(message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="app">
      <header className="hero">
        <div className="hero-content">
          <h1>Multi-Agent Orchestrator</h1>
          <p>
            Follow the Planner → Researcher → Synthesizer → Executor → Reviewer
            conversation in a clean Apple-inspired interface.
          </p>
        </div>
      </header>

      <section className="card">
        <label htmlFor="question">Ask the team a question</label>
        <textarea
          id="question"
          placeholder="How can we improve our onboarding experience?"
          value={question}
          onChange={(event) => setQuestion(event.target.value)}
          rows={4}
        />
        <div className="controls">
          <label className="switch">
            <input
              type="checkbox"
              checked={dryRun}
              onChange={(event) => setDryRun(event.target.checked)}
            />
            <span>Use mock mode (skip Ollama)</span>
          </label>
          <label className="switch">
            <input
              type="checkbox"
              checked={skipTests}
              onChange={(event) => setSkipTests(event.target.checked)}
            />
            <span>Skip self-tests</span>
          </label>
          <button type="button" onClick={runOrchestrator} disabled={loading}>
            {loading ? "Running…" : "Run orchestrator"}
          </button>
        </div>
        <div className="status">
          {loading && <span>Working…</span>}
          {error && <span className="error">Error: {error}</span>}
          {!loading && !error && sharedState && (
            <span>Completed in {nodeEvents.length} stages</span>
          )}
        </div>
      </section>

      {reviewerSummary && (
        <section className="card final-card">
          <div className="final-header">
            <h2>Final decision</h2>
            <span className={reviewerSummary.approved ? "badge ok" : "badge issue"}>
              {reviewerSummary.approved ? "Approved" : "Needs changes"}
            </span>
          </div>
          <p className="final-copy">
            {reviewerSummary.final || "No reviewer summary available."}
          </p>
          {executorOutput && (
            <div className="final-response">
              <h3>Final response</h3>
              {executorOutput.response && <p>{executorOutput.response}</p>}
              {executorOutput.actions.length > 0 && (
                <div className="final-section">
                  <h4>Actions</h4>
                  <ol>
                    {executorOutput.actions.map((action, index) => {
                      const title =
                        (typeof action.title === "string" && action.title.trim()) ||
                        (typeof action.tool === "string" && action.tool.trim()) ||
                        `Step ${index + 1}`;
                      const description =
                        (typeof action.description === "string" && action.description.trim()) ||
                        (typeof action.summary === "string" && action.summary.trim()) ||
                        null;
                      return (
                        <li key={index}>
                          <strong>{title}</strong>
                          {description && <span>: {description}</span>}
                        </li>
                      );
                    })}
                  </ol>
                </div>
              )}
              {executorOutput.artifacts.length > 0 && (
                <div className="final-section">
                  <h4>Artifacts</h4>
                  <ul>
                    {executorOutput.artifacts.map((artifact, index) => {
                      const title =
                        (typeof artifact.title === "string" && artifact.title.trim()) ||
                        `Artifact ${index + 1}`;
                      const description =
                        (typeof artifact.description === "string" && artifact.description.trim()) ||
                        null;
                      return (
                        <li key={index}>
                          <strong>{title}</strong>
                          {description && <span>: {description}</span>}
                        </li>
                      );
                    })}
                  </ul>
                </div>
              )}
              {executorOutput.sources.length > 0 && (
                <div className="final-section">
                  <h4>Sources</h4>
                  <ul>
                    {executorOutput.sources.map((source, index) => {
                      if (source.href) {
                        return (
                          <li key={index}>
                            <a href={source.href} target="_blank" rel="noreferrer">
                              {source.label || source.href}
                            </a>
                          </li>
                        );
                      }
                      return <li key={index}>{source.label}</li>;
                    })}
                  </ul>
                </div>
              )}
            </div>
          )}
          {sharedState?.trace_id && (
            <p className="muted">Trace ID {sharedState.trace_id as string}</p>
          )}
        </section>
      )}

      <section className="card">
        <h2>Agent timeline</h2>
        {nodeEvents.length === 0 ? (
          <p className="muted">
            {loading
              ? "Agents are thinking…"
              : "Run the orchestrator to see each agent’s response."}
          </p>
        ) : (
          <ol className="timeline">
            {nodeEvents.map((event, index) => (
              <li key={`${event.node}-${event.timestamp}`} className="event">
                <div className="event-header">
                  <div>
                    <span className="event-step">{index + 1}</span>
                    <strong>{event.node}</strong>
                  </div>
                  <span className="event-outcome">{event.outcome}</span>
                </div>
                <pre>{JSON.stringify(event.output ?? {}, null, 2)}</pre>
              </li>
            ))}
          </ol>
        )}
      </section>

      {sharedState && (
        <section className="card">
          <h2>Raw shared state</h2>
          <pre className="state-block">
            {JSON.stringify(sharedState, null, 2)}
          </pre>
        </section>
      )}
    </main>
  );
}
