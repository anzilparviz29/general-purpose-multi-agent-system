"use client";

import { useEffect, useMemo, useState } from "react";
import {
  EVALUATION_SUMMARY,
  MCP_REGISTRATIONS,
  OBSERVABILITY_ENV_KEYS,
  PERFORMANCE_METRICS,
  REGISTERED_AGENTS
} from "@/app/lib/observability";

type TabId = "credentials" | "agents" | "evaluations";

const tabs: { id: TabId; label: string }[] = [
  { id: "credentials", label: "User & Credential Management" },
  { id: "agents", label: "Agents, Tool & MCP Registrations" },
  { id: "evaluations", label: "Evaluations" }
];

type EnvMap = Record<string, string>;
type LiveMetrics = {
  speedMs: number;
  successRate: number; // 0..1
  userSentiment: { thumbsUp: number; thumbsDown: number };
};

export default function ObservabilityPage() {
  const [activeTab, setActiveTab] = useState<TabId>("credentials");
  const [envValues, setEnvValues] = useState<EnvMap>({});
  const [envDirty, setEnvDirty] = useState<EnvMap>({});
  const [envLoading, setEnvLoading] = useState(true);
  const [envStatus, setEnvStatus] = useState<"idle" | "saving" | "success" | "error">("idle");
  const [liveMetrics, setLiveMetrics] = useState<LiveMetrics>(() => ({
    speedMs: PERFORMANCE_METRICS.speedMs,
    successRate: PERFORMANCE_METRICS.successRate,
    userSentiment: {
      thumbsUp: PERFORMANCE_METRICS.userSentiment.thumbsUp,
      thumbsDown: PERFORMANCE_METRICS.userSentiment.thumbsDown
    }
  }));
  const [recentRuns, setRecentRuns] = useState<any[]>([]);

  useEffect(() => {
    let mounted = true;
    async function fetchEnv() {
      try {
        const response = await fetch("/api/settings/env");
        if (!response.ok) throw new Error("Failed to load env values");
        const payload = (await response.json()) as { values?: EnvMap };
        if (mounted && payload.values) {
          setEnvValues(payload.values);
          setEnvDirty({});
        }
      } catch (err) {
        console.error(err);
        if (mounted) setEnvStatus("error");
      } finally {
        if (mounted) setEnvLoading(false);
      }
    }
    fetchEnv();
    return () => {
      mounted = false;
    };
  }, []);

  // Poll backend metrics for real-time observability
  useEffect(() => {
    let mounted = true;
    let timer: ReturnType<typeof setInterval> | undefined;
    let timer2: ReturnType<typeof setInterval> | undefined;
    async function fetchMetrics() {
      try {
        const res = await fetch("/api/orchestrator/metrics", { cache: "no-store" });
        if (!res.ok) return;
        const data = await res.json();
        if (!mounted || !data) return;
        const next = {
          speedMs: typeof data.speed_ms_avg === "number" ? Math.max(0, Math.round(data.speed_ms_avg)) : liveMetrics.speedMs,
          successRate: typeof data.success_rate === "number" ? Math.max(0, Math.min(1, data.success_rate)) : liveMetrics.successRate,
          userSentiment: {
            thumbsUp: data.user_sentiment?.thumbs_up ?? liveMetrics.userSentiment.thumbsUp,
            thumbsDown: data.user_sentiment?.thumbs_down ?? liveMetrics.userSentiment.thumbsDown
          }
        };
        setLiveMetrics(next);
      } catch {
        // ignore transient errors
      }
    }
    async function fetchRecent() {
      try {
        const res = await fetch("/api/orchestrator/recent", { cache: "no-store" });
        if (!res.ok) return;
        const data = await res.json();
        if (!mounted || !data?.runs) return;
        setRecentRuns(Array.isArray(data.runs) ? data.runs : []);
      } catch {}
    }
    // initial + interval
    fetchMetrics();
    fetchRecent();
    timer = setInterval(fetchMetrics, 2000);
    timer2 = setInterval(fetchRecent, 3000);
    return () => {
      mounted = false;
      if (timer) clearInterval(timer);
      if (timer2) clearInterval(timer2);
    };
  }, []);

  const hasPendingChanges = useMemo(() => Object.keys(envDirty).length > 0, [envDirty]);

  async function handleSaveEnv() {
    setEnvStatus("saving");
    try {
      const response = await fetch("/api/settings/env", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ updates: envDirty })
      });
      if (!response.ok) throw new Error("Save failed");
      const payload = (await response.json()) as { values?: EnvMap };
      if (payload.values) {
        setEnvValues(payload.values);
        setEnvDirty({});
      }
      setEnvStatus("success");
      setTimeout(() => setEnvStatus("idle"), 2000);
    } catch (err) {
      console.error(err);
      setEnvStatus("error");
    }
  }

  return (
    <main className="obs-page">
      <header className="obs-hero">
        <div>
          <p className="obs-eyebrow">Control Plane</p>
          <h1>Observability</h1>
          <p className="obs-subtitle">
            Monitor credentials, registered agents, and evaluation signals powering the multi-agent
            orchestrator.
          </p>
        </div>
        <div className="obs-metrics">
          <div>
            <span className="obs-metric-value">{liveMetrics.speedMs} ms</span>
            <span className="obs-metric-label">Avg. execution speed</span>
          </div>
          <div>
            <span className="obs-metric-value">{(liveMetrics.successRate * 100).toFixed(0)}%</span>
            <span className="obs-metric-label">Task success rate</span>
          </div>
          <div>
            <span className="obs-metric-value">
              {liveMetrics.userSentiment.thumbsUp} ↑ ·{" "}
              {liveMetrics.userSentiment.thumbsDown} ↓
            </span>
            <span className="obs-metric-label">User sentiment</span>
          </div>
        </div>
      </header>

      <nav className="obs-tabs" role="tablist" aria-label="Observability sections">
        {tabs.map((tab) => (
          <button
            key={tab.id}
            role="tab"
            aria-selected={activeTab === tab.id}
            className={`obs-tab ${activeTab === tab.id ? "is-active" : ""}`}
            onClick={() => setActiveTab(tab.id)}
          >
            {tab.label}
          </button>
        ))}
      </nav>

      <section className="obs-panel">
        {activeTab === "credentials" && (
          <CredentialPanel
            envValues={envValues}
            envDirty={envDirty}
            setEnvDirty={setEnvDirty}
            loading={envLoading}
            status={envStatus}
            hasChanges={hasPendingChanges}
            onSave={handleSaveEnv}
          />
        )}

        {activeTab === "agents" && <AgentsPanel />}

        {activeTab === "evaluations" && (
          <EvaluationsPanel liveMetrics={liveMetrics} recentRuns={recentRuns} />
        )}
      </section>
    </main>
  );
}

function CredentialPanel({
  envValues,
  envDirty,
  setEnvDirty,
  loading,
  status,
  hasChanges,
  onSave
}: {
  envValues: EnvMap;
  envDirty: EnvMap;
  setEnvDirty: (value: EnvMap | ((prev: EnvMap) => EnvMap)) => void;
  loading: boolean;
  status: "idle" | "saving" | "success" | "error";
  hasChanges: boolean;
  onSave: () => void;
}) {
  if (loading) {
    return <div className="obs-loading">Loading credentials…</div>;
  }

  function handleChange(key: string, value: string) {
    setEnvDirty((prev) => {
      const next = { ...prev, [key]: value };
      if (value === envValues[key]) {
        const { [key]: _, ...rest } = next;
        return rest;
      }
      return next;
    });
  }

  return (
    <div className="obs-card">
      <div className="obs-card__header">
        <div>
          <h2>Service credentials</h2>
          <p>Update ServiceNow, Azure OpenAI, and Ollama keys directly from this console.</p>
        </div>
        <div className="obs-card__actions">
          <button
            className="obs-button"
            onClick={onSave}
            disabled={!hasChanges || status === "saving"}
            aria-live="polite"
          >
            {status === "saving" ? "Saving…" : "Save changes"}
          </button>
          {status === "success" && <span className="obs-status success">Saved</span>}
          {status === "error" && <span className="obs-status error">Error saving</span>}
        </div>
      </div>

      <div className="obs-grid">
        {OBSERVABILITY_ENV_KEYS.map((key) => (
          <label key={key} className="obs-field">
            <span>{key}</span>
            <input
              type="text"
              value={envDirty[key] ?? envValues[key] ?? ""}
              onChange={(event) => handleChange(key, event.target.value)}
              placeholder="Not set"
            />
          </label>
        ))}
      </div>
    </div>
  );
}

function AgentsPanel() {
  return (
    <div className="obs-stack">
      <div className="obs-card">
        <div className="obs-card__header">
          <div>
            <h2>Registered agents</h2>
            <p>Every agent in the DAG along with its current health state.</p>
          </div>
        </div>
        <div className="obs-agent-grid">
          {REGISTERED_AGENTS.map((agent) => (
            <article key={agent.name} className="obs-agent-card">
              <header>
                <h3>{agent.name}</h3>
                <span className={`obs-pill status-${agent.status}`}>{agent.status}</span>
              </header>
              <dl>
                <div>
                  <dt>Role</dt>
                  <dd>{agent.role}</dd>
                </div>
                <div>
                  <dt>Focus</dt>
                  <dd>{agent.focus}</dd>
                </div>
              </dl>
            </article>
          ))}
        </div>
      </div>

      <div className="obs-card">
        <div className="obs-card__header">
          <div>
            <h2>Registered MCP tools</h2>
            <p>Toolchains exposed to the Executor along with their scopes.</p>
          </div>
        </div>
        <ul className="obs-mcp-list">
          {MCP_REGISTRATIONS.map((entry) => (
            <li key={entry.name}>
              <div className="obs-mcp-title">
                <strong>{entry.name}</strong>
                <span>{entry.scope}</span>
              </div>
              <code>{entry.tools.join(", ")}</code>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

function EvaluationsPanel({ liveMetrics, recentRuns }: { liveMetrics: LiveMetrics; recentRuns: Array<any> }) {
  return (
    <div className="obs-card">
      <div className="obs-card__header">
        <div>
          <h2>Performance & Policy Evaluations</h2>
          <p>Live RAG metrics, task-level audits, and compliance guardrails.</p>
        </div>
      </div>
      <div className="obs-eval-grid">
        <article>
          <h3>Performance observability</h3>
          <ul>
            <li>
              Speed: <strong>{liveMetrics.speedMs} ms</strong>
            </li>
            <li>
              User experience:{" "}
              <strong>
                {liveMetrics.userSentiment.thumbsUp} thumbs up ·{" "}
                {liveMetrics.userSentiment.thumbsDown} thumbs down
              </strong>
            </li>
          </ul>
        </article>
        <article>
          <h3>Recent runs</h3>
          {recentRuns && recentRuns.length > 0 ? (
            <ul>
              {recentRuns.map((run, i) => (
                <li key={i}>
                  <span>{new Date((run.ts ?? Date.now()) * 1000).toLocaleTimeString()} · {run.duration_ms} ms · {run.success ? "ok" : "error"}</span>
                  {run.link ? (
                    <>
                      {" "}- <a href={run.link} target="_blank" rel="noreferrer">View trace</a>
                    </>
                  ) : run.trace_id ? (
                    <>
                      {" "}- <code>{run.trace_id}</code>
                    </>
                  ) : null}
                </li>
              ))}
            </ul>
          ) : (
            <p>No recent runs.</p>
          )}
        </article>
        {EVALUATION_SUMMARY.map((section) => (
          <article key={section.title}>
            <h3>{section.title}</h3>
            <ul>
              {section.entries.map((entry) => (
                <li key={entry.metric}>
                  {entry.metric}: <strong>{entry.value}</strong>
                </li>
              ))}
            </ul>
          </article>
        ))}
      </div>
    </div>
  );
}
