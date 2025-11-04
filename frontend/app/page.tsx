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
  const [selectedAgent, setSelectedAgent] = useState<AgentCard | null>(null);

  const nodeEvents = useMemo(
    () => events.filter((event) => event.type === "node_completed"),
    [events]
  );

  const latestEvents = useMemo(() => {
    const map: Record<string, AgentEvent> = {};
    nodeEvents.forEach((event) => {
      if (event.node) {
        map[event.node] = event;
      }
    });
    return map;
  }, [nodeEvents]);

  const formatActivityTime = (node: string) => {
    const event = latestEvents[node];
    if (!event?.timestamp) return "—";
    const date = new Date(event.timestamp * 1000);
    return date.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", second: "2-digit" });
  };

  const closeModal = () => setSelectedAgent(null);

  const shorten = useMemo(
    () =>
      (text: string, max = 220) =>
        text.length > max ? `${text.slice(0, max)}…` : text,
    []
  );

  type AgentCard = {
    id: string;
    name: string;
    role: string;
    icon: string;
    status: "active" | "idle";
    currentTask: string;
    primaryMetric: { label: string; value: string; percent: number };
    stats: Array<{ label: string; value: string | number }>;
    lastActivity: string;
    footer: string;
    details: string[];
    links: string[];
    summary: string;
    output: Record<string, unknown> | null;
  };

  const agentCards: AgentCard[] = useMemo(() => {
    const plannerOutput = sharedState?.Planner_output as
      | { steps?: Array<Record<string, unknown>>; needs_research?: boolean; notes?: string }
      | undefined;
    const researcherOutput = sharedState?.Researcher_output as
      | { findings?: Array<Record<string, unknown>>; citations?: Array<Record<string, unknown>> }
      | undefined;
    const synthesizerOutput = sharedState?.Synthesizer_output as
      | { draft?: string; sections?: Array<Record<string, unknown>> }
      | undefined;
    const executorOutputRaw = sharedState?.Executor_output as
      | { response?: string; actions?: Array<Record<string, unknown>>; artifacts?: Array<Record<string, unknown>>; sources?: Array<unknown> }
      | undefined;
    const reviewerOutput = sharedState?.Reviewer_output as
      | { approved?: boolean; issues?: Array<Record<string, unknown>>; final?: string }
      | undefined;

    const plannerSteps = Array.isArray(plannerOutput?.steps) ? plannerOutput.steps.length : 0;
    const researcherFindings = Array.isArray(researcherOutput?.findings) ? researcherOutput.findings.length : 0;
    const researcherCitations = Array.isArray(researcherOutput?.citations) ? researcherOutput.citations.length : 0;
    const synthesizerSections = Array.isArray(synthesizerOutput?.sections) ? synthesizerOutput.sections.length : 0;
    const executorActions = Array.isArray(executorOutputRaw?.actions) ? executorOutputRaw.actions.length : 0;
    const executorArtifacts = Array.isArray(executorOutputRaw?.artifacts) ? executorOutputRaw.artifacts.length : 0;
    const reviewerIssues = Array.isArray(reviewerOutput?.issues) ? reviewerOutput.issues.length : 0;

    const snippet = (text?: string, max = 180) => {
      if (!text) return "";
      const compact = text.replace(/\s+/g, " ").trim();
      return compact.length > max ? `${compact.slice(0, max)}…` : compact;
    };

    const plannerDetails = (() => {
      const details: string[] = [];
      if (plannerOutput?.notes) {
        details.push(snippet(plannerOutput.notes, 240));
      }
      if (Array.isArray(plannerOutput?.steps)) {
        plannerOutput.steps.forEach((step, index) => {
          if (step && typeof step === "object") {
            const owner =
              (step as { owner?: string }).owner ||
              (step as { role?: string }).role ||
              "";
            const action =
              (step as { action?: string }).action ||
              (step as { goal?: string }).goal ||
              "";
            if (!action) return;
            const prefix = owner ? `${owner}: ` : "";
            details.push(`${index + 1}. ${prefix}${snippet(action, 220)}`);
          } else if (typeof step === "string") {
            details.push(`${index + 1}. ${snippet(step, 220)}`);
          }
        });
      }
      if (!details.length) {
        details.push("Planner workflow steps not captured yet.");
      }
      return details;
    })();

    const researcherDetails = (() => {
      const details: string[] = [];
      if (Array.isArray(researcherOutput?.findings)) {
        researcherOutput.findings.slice(0, 8).forEach((finding, index) => {
          if (finding && typeof finding === "object") {
            const text =
              (finding as { point?: string }).point ??
              (finding as { claim?: string }).claim ??
              JSON.stringify(finding);
            details.push(`${index + 1}. ${snippet(text, 220)}`);
          } else if (typeof finding === "string") {
            details.push(`${index + 1}. ${snippet(finding, 220)}`);
          }
        });
      }
      if (Array.isArray(researcherOutput?.citations)) {
        researcherOutput.citations.slice(0, 4).forEach((citation) => {
          if (citation && typeof citation === "object") {
            const title = (citation as { title?: string }).title;
            const source = (citation as { source?: string }).source;
            const url = (citation as { url?: string }).url;
            details.push(`Source: ${snippet(title || source || url, 220)}`);
          } else if (typeof citation === "string") {
            details.push(`Source: ${snippet(citation, 220)}`);
          }
        });
      }
      if (!details.length) {
        details.push("No research findings recorded.");
      }
      return details;
    })();

    const synthesizerDetails = (() => {
      const details: string[] = [];
      if (synthesizerOutput?.draft) {
        details.push(snippet(synthesizerOutput.draft, 240));
      }
      if (Array.isArray(synthesizerOutput?.sections)) {
        synthesizerOutput.sections.slice(0, 8).forEach((section, index) => {
          if (section && typeof section === "object") {
            const title = (section as { title?: string }).title;
            const content = (section as { content?: string }).content;
            if (!content) return;
            const prefix = title ? `${index + 1}. ${title}: ` : `${index + 1}. `;
            details.push(`${prefix}${snippet(content, 220)}`);
          } else if (typeof section === "string") {
            details.push(`${index + 1}. ${snippet(section, 220)}`);
          }
        });
      }
      if (!details.length) {
        details.push("Synthesizer has not produced a draft yet.");
      }
      return details;
    })();

    const executorDetails = (() => {
      const details: string[] = [];
      if (executorOutputRaw?.response) {
        details.push(snippet(executorOutputRaw.response, 240));
      }
      if (Array.isArray(executorOutputRaw?.actions)) {
        executorOutputRaw.actions.slice(0, 8).forEach((action, index) => {
          if (action && typeof action === "object") {
            const description =
              (action as { description?: string }).description ||
              (action as { summary?: string }).summary ||
              (action as { detail?: string }).detail ||
              JSON.stringify(action);
            details.push(`${index + 1}. ${snippet(description, 220)}`);
          } else if (typeof action === "string") {
            details.push(`${index + 1}. ${snippet(action, 220)}`);
          }
        });
      }
      if (Array.isArray(executorOutputRaw?.artifacts)) {
        executorOutputRaw.artifacts.slice(0, 4).forEach((artifact, index) => {
          if (artifact && typeof artifact === "object") {
            const title = (artifact as { title?: string }).title;
            const description =
              (artifact as { description?: string }).description ||
              (artifact as { content?: string }).content;
            if (!description) return;
            details.push(`${index + 1}. ${title ? `${title}: ` : ""}${snippet(description, 220)}`);
          } else if (typeof artifact === "string") {
            details.push(`${index + 1}. ${snippet(artifact, 220)}`);
          }
        });
      }
      if (!details.length) {
        details.push("Executor output pending.");
      }
      return details;
    })();

    const reviewerDetails = (() => {
      const details: string[] = [];
      if (reviewerOutput?.final) {
        details.push(snippet(reviewerOutput.final, 240));
      }
      if (Array.isArray(reviewerOutput?.issues)) {
        reviewerOutput.issues.slice(0, 8).forEach((issue, index) => {
          if (issue && typeof issue === "object") {
            const text =
              (issue as { detail?: string }).detail ||
              (issue as { message?: string }).message ||
              JSON.stringify(issue);
            details.push(`${index + 1}. ${snippet(text, 220)}`);
          } else if (typeof issue === "string") {
            details.push(`${index + 1}. ${snippet(issue, 220)}`);
          }
        });
      }
      if (!details.length) {
        details.push("Reviewer feedback not available yet.");
      }
      return details;
    })();

    const plannerSummary = plannerSteps > 0
      ? "Plan ready — open output to review steps."
      : "Awaiting plan from Planner.";

    const researcherSummary = researcherFindings > 0
      ? "Research findings available — view output for details."
      : "Researcher awaiting assignment.";

    const synthesizerSummary = synthesizerOutput?.draft
      ? "Draft prepared — inspect via View output."
      : "Synthesizer awaiting prior agents.";

    const executorSummary = executorActions > 0
      ? "Action plan ready — see output for next steps."
      : "Executor standing by for draft.";

    const reviewerSummary = reviewerOutput
      ? reviewerOutput.approved
        ? "Approved — see output for final notes."
        : "Rework requested — details in output."
      : "Reviewer awaiting Executor submission.";

    return [
      {
        id: "Planner",
        name: "Strategic Planner Agent",
        role: "Planner",
        icon: "🗺️",
        status: plannerSteps > 0 || plannerOutput?.notes ? "active" : "idle",
        currentTask:
          plannerSteps > 0
            ? `Structured ${plannerSteps} orchestration ${plannerSteps === 1 ? "step" : "steps"}`
            : "Awaiting mission briefing",
        primaryMetric: {
          label: "Plan Coverage",
          value: plannerSteps > 0 ? "100%" : "0%",
          percent: plannerSteps > 0 ? 100 : 0
        },
        stats: [
          { label: "Steps", value: plannerSteps },
          { label: "Needs Research", value: plannerOutput?.needs_research ? "Yes" : "No" }
        ],
        lastActivity: formatActivityTime("Planner"),
        footer: plannerOutput?.notes || "No planner notes captured yet.",
        details: plannerDetails,
        links: [
          plannerOutput?.needs_research ? "Planner ➜ Researcher" : "Planner ➜ Synthesizer"
        ],
        summary: plannerSummary,
        output: plannerOutput ? (plannerOutput as Record<string, unknown>) : null
      },
      {
        id: "Researcher",
        name: "Knowledge Researcher Agent",
        role: "Researcher",
        icon: "🔍",
        status: researcherFindings > 0 ? "active" : "idle",
        currentTask:
          researcherFindings > 0
            ? `Compiled ${researcherFindings} key findings`
            : "Standing by for research requests",
        primaryMetric: {
          label: "Success Rate",
          value: researcherFindings > 0 ? "100%" : "0%",
          percent: researcherFindings > 0 ? 100 : 0
        },
        stats: [
          { label: "Findings", value: researcherFindings },
          { label: "Citations", value: researcherCitations }
        ],
        lastActivity: formatActivityTime("Researcher"),
        footer: researcherFindings > 0 ? "Research package compiled." : "No research performed yet.",
        details: researcherDetails,
        links: ["Researcher ➜ Synthesizer"],
        summary: researcherSummary,
        output: researcherOutput ? (researcherOutput as Record<string, unknown>) : null
      },
      {
        id: "Synthesizer",
        name: "Solution Synthesizer Agent",
        role: "Synthesizer",
        icon: "🧠",
        status: synthesizerSections > 0 || synthesizerOutput?.draft ? "active" : "idle",
        currentTask:
          synthesizerSections > 0
            ? `Assembled ${synthesizerSections} narrative ${synthesizerSections === 1 ? "section" : "sections"}`
            : "Awaiting planner & researcher output",
        primaryMetric: {
          label: "Draft Quality",
          value: synthesizerSections > 0 ? "100%" : "0%",
          percent: synthesizerSections > 0 ? 100 : 0
        },
        stats: [
          { label: "Sections", value: synthesizerSections },
          { label: "Draft", value: synthesizerOutput?.draft ? "Ready" : "Pending" }
        ],
        lastActivity: formatActivityTime("Synthesizer"),
        footer: synthesizerOutput?.draft ? "Draft ready for review." : "Draft not generated yet.",
        details: synthesizerDetails,
        links: ["Synthesizer ➜ Executor"],
        summary: synthesizerSummary,
        output: synthesizerOutput ? (synthesizerOutput as Record<string, unknown>) : null
      },
      {
        id: "Executor",
        name: "Execution Agent",
        role: "Executor",
        icon: "⚙️",
        status: executorActions > 0 || executorArtifacts > 0 || executorOutputRaw?.response ? "active" : "idle",
        currentTask:
          executorActions > 0
            ? `Prepared ${executorActions} actionable follow-up ${executorActions === 1 ? "item" : "items"}`
            : "Awaiting synthesized solution",
        primaryMetric: {
          label: "Delivery Ready",
          value: executorActions > 0 ? "100%" : "0%",
          percent: executorActions > 0 ? 100 : 0
        },
        stats: [
          { label: "Actions", value: executorActions },
          { label: "Artifacts", value: executorArtifacts }
        ],
        lastActivity: formatActivityTime("Executor"),
        footer: executorOutputRaw?.response ? "Executor response published." : "No final response generated yet.",
        details: executorDetails,
        links: ["Executor ➜ Reviewer"],
        summary: executorSummary,
        output: executorOutputRaw ? (executorOutputRaw as Record<string, unknown>) : null
      },
      {
        id: "Reviewer",
        name: "Quality Reviewer Agent",
        role: "Reviewer",
        icon: "✅",
        status: reviewerOutput ? "active" : "idle",
        currentTask: reviewerOutput
          ? reviewerOutput.approved
            ? "Marked solution as approved"
            : "Flagged issues for rework"
          : "Awaiting executor submission",
        primaryMetric: {
          label: "Approval Status",
          value: reviewerOutput ? (reviewerOutput.approved ? "Approved" : "Rework") : "Pending",
          percent: reviewerOutput ? (reviewerOutput.approved ? 100 : 50) : 0
        },
        stats: [
          { label: "Issues", value: reviewerIssues },
          { label: "Decision", value: reviewerOutput ? (reviewerOutput.approved ? "Approved" : "Changes") : "Pending" }
        ],
        lastActivity: formatActivityTime("Reviewer"),
        footer: reviewerOutput
          ? reviewerOutput.approved
            ? "Review completed with approval."
            : "Revisions requested."
          : "No reviewer feedback available yet.",
        details: reviewerDetails,
        links: reviewerOutput
          ? reviewerOutput.approved
            ? ["Reviewer ➜ DONE"]
            : ["Reviewer ➜ Synthesizer (rework)"]
          : [],
        summary: reviewerSummary,
        output: reviewerOutput ? (reviewerOutput as Record<string, unknown>) : null
      }
    ];
  }, [sharedState, latestEvents]);

  const executorCard = useMemo(
    () => agentCards.find((card) => card.id === "Executor"),
    [agentCards]
  );

  const finalResponseText = useMemo(() => {
    if (!executorCard?.output) return null;
    const raw = executorCard.output as { response?: unknown };
    return typeof raw.response === "string" ? raw.response.trim() : null;
  }, [executorCard]);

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
    <div className="app-shell">
      <header className="top-nav">
        <div className="brand">
          <span className="brand-icon">✈️</span>
          <div>
            <strong>ACME Operations Control</strong>
            <span>Multi-Agent Workspace</span>
          </div>
        </div>
        <nav className="nav-links">
          <button type="button" className="nav-link">IT Operations</button>
          <button type="button" className="nav-link active">Multi-Agent</button>
          <button type="button" className="nav-link">Flight Operations</button>
          <button type="button" className="nav-link">Passenger Portal</button>
        </nav>
        <div className="nav-status">
          <span className="status-pill ok">All Systems Operational</span>
          <div className="nav-meta">
            <span>LIS Terminal 1</span>
            <span>{new Date().toLocaleString()}</span>
          </div>
        </div>
      </header>

      <main className="app">
        <section className="hero">
          <div className="hero-heading">
            <div>
              <h1>Multi-Agent System Console</h1>
              <p>
                Coordinate Planner, Researcher, Synthesizer, Executor, and Reviewer agents with a clear mission summary,
                real-time timeline, and full shared state visibility.
              </p>
            </div>
            <div className="hero-actions">
              <button type="button" className="secondary">Refresh Data</button>
              <button type="button" className="secondary warn">Clean Inappropriate Offers</button>
              <button type="button" className="secondary danger">Wipe All Data</button>
            </div>
          </div>
          <div className="hero-metrics">
            <div className="metric-card">
              <span className="metric-label">Active Agents</span>
              <span className="metric-value">{sharedState ? 5 : 0}</span>
            </div>
            <div className="metric-card">
              <span className="metric-label">Stages Completed</span>
              <span className="metric-value">{nodeEvents.length}</span>
            </div>
            <div className="metric-card">
              <span className="metric-label">Trace ID</span>
              <span className="metric-value">
                {sharedState?.trace_id ? (sharedState.trace_id as string) : "—"}
              </span>
            </div>
            <div className="metric-card">
              <span className="metric-label">Last Update</span>
              <span className="metric-value">{new Date().toLocaleTimeString()}</span>
            </div>
          </div>
        </section>

        <section className="card agent-status">
          <div className="section-header">
            <div>
              <h2>Multi-Agent System Status</h2>
              <p className="section-subtitle">
                Live health snapshot for every agent in the orchestration chain.
              </p>
            </div>
            <span className="section-chip">{sharedState ? "Run complete" : "Awaiting run"}</span>
          </div>
          <div className="agent-grid">
            {agentCards.map((card) => (
              <article key={card.id} className={`agent-card ${card.status}`}>
                <div className="agent-card-header">
                  <div className="agent-card-title">
                    <span className="agent-icon">{card.icon}</span>
                    <div>
                      <h3>{card.name}</h3>
                      <span>{card.role}</span>
                    </div>
                  </div>
                  <span className={`agent-status-badge ${card.status}`}>
                    {card.status === "active" ? "active" : "idle"}
                  </span>
                </div>
                <div className="agent-task">
                  <span className="label">Current Task</span>
                  <p>{card.currentTask}</p>
                </div>
                <div className="agent-progress">
                  <div className="agent-progress-top">
                    <span>{card.primaryMetric.label}</span>
                    <span className="agent-progress-value">{card.primaryMetric.value}</span>
                  </div>
                  <div className="agent-progress-bar">
                    <span style={{ width: `${card.primaryMetric.percent}%` }} />
                  </div>
                </div>
                <div className="agent-stat-grid">
                  {card.stats.map((stat) => (
                    <div key={stat.label} className="agent-stat">
                      <span className="stat-label">{stat.label}</span>
                      <span className="stat-value">{stat.value}</span>
                    </div>
                  ))}
                </div>
                <div className="agent-body">
                  <div className="agent-body-main">
                    <div className="agent-summary">
                      <p>{card.summary}</p>
                    </div>
                    {Array.isArray(card.links) && card.links.length > 0 && (
                      <div className="agent-links">
                        {card.links.map((link) => (
                          <span key={link}>{link}</span>
                        ))}
                      </div>
                    )}
                    <button
                      type="button"
                      className="agent-button"
                      onClick={() => setSelectedAgent(card)}
                    >
                      View output
                    </button>
                  </div>
                  <div className="agent-footer">
                    <span className="footnote">{card.footer}</span>
                    <span className="activity">Last activity · {card.lastActivity}</span>
                  </div>
                </div>
              </article>
            ))}
          </div>
        </section>

        {executorCard && (
          <section className="card final-response-card">
            <div className="final-response-header">
              <div>
                <h2>Final response</h2>
                <p className="section-subtitle">Latest output prepared for delivery.</p>
              </div>
              <button
                type="button"
                className="agent-button"
                onClick={() => setSelectedAgent(executorCard)}
              >
                View executor output
              </button>
            </div>
            <div className="final-response-body">
              {finalResponseText ? (
                <p>{shorten(finalResponseText, 320)}</p>
              ) : (
                <p>The executor has not produced a final response yet.</p>
              )}
            </div>
          </section>
        )}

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

        {selectedAgent && (
          <div className="modal-backdrop" onClick={closeModal}>
            <div
              className="modal-panel"
              role="dialog"
              aria-modal="true"
              aria-labelledby="agent-modal-title"
              onClick={(event) => event.stopPropagation()}
            >
              <div className="modal-header">
                <div>
                  <h3 id="agent-modal-title">{selectedAgent.name} Output</h3>
                  <p>{selectedAgent.role}</p>
                </div>
                <button type="button" className="modal-close" onClick={closeModal} aria-label="Close">
                  ×
                </button>
              </div>
              <div className="modal-body">
                <section className="modal-section">
                  <h4>Highlights</h4>
                  <div className="modal-list">
                    {selectedAgent.details.map((detail, index) => (
                      <p key={index}>{detail}</p>
                    ))}
                  </div>
                </section>
                <section className="modal-section">
                  <h4>Raw Output</h4>
                  <div className="modal-code">
                    {selectedAgent.output ? (
                      <pre>{JSON.stringify(selectedAgent.output, null, 2)}</pre>
                    ) : (
                      <p>No structured output captured for this agent yet.</p>
                    )}
                  </div>
                </section>
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
