"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import type { FormEvent } from "react";

type WebhookEvent = {
  received_at?: number;
  auto_run_client_id?: string;
  record?: Record<string, unknown>;
  payload?: Record<string, unknown> & { result?: unknown };
};

type Preset = {
  id: string;
  label: string;
  systemId: string;
  issue: string;
  temperature: number;
  vibration: number;
  movement: number;
  prediction: string;
  logs: string;
  sqlAction: string;
};

const API_BASE =
  process.env.NEXT_PUBLIC_API_BASE?.replace(/\/$/, "") || "/api/orchestrator";

const PRESETS: Preset[] = [
  {
    id: "motor_overheat",
    label: "Motor overheating + vibration",
    systemId: "Motor-01",
    issue: "Predictive maintenance alert: Motor-01 is overheating and vibrating above safe threshold.",
    temperature: 88,
    vibration: 9.2,
    movement: 0,
    prediction: "Failure risk in 30-45 minutes without throttling.",
    logs: [
      "[telemetry] temp=88.0C vibration=9.2mm/s movement=stalled",
      "[anomaly] bearing wear pattern matches last week's failure",
      "[safety] auto-throttle requested before shutdown"
    ].join("\n"),
    sqlAction:
      "Create table maintenance_alerts (id int auto_increment primary key, motor_id varchar(64), temp_c float, vibration float, movement_state varchar(16), status varchar(32), created_at timestamp default current_timestamp); then insert a row for Motor-01 with status 'auto_throttled'."
  },
  {
    id: "conveyor_jam",
    label: "Conveyor jammed + heat spike",
    systemId: "Conveyor-02",
    issue: "Conveyor-02 jam detected, temperature rising and movement sensor flatlined.",
    temperature: 92,
    vibration: 8.6,
    movement: 0,
    prediction: "Line will halt within 20 minutes unless slowed and cleared.",
    logs: [
      "[telemetry] temp=92.4C vibration=8.6mm/s movement=stopped",
      "[anomaly] torque spike vs baseline +32%",
      "[alert] jam in zone B2, recommend slow-down and maintenance task"
    ].join("\n"),
    sqlAction:
      "Insert an incident row into maintenance_alerts for Conveyor-02 with action 'slow_line_and_dispatch', include temp_c and vibration metrics. If the table does not exist, create it with columns (id, asset, issue, action, temp_c, vibration, status, created_at timestamp default current_timestamp)."
  },
  {
    id: "db_schema",
    label: "Database schema drift",
    systemId: "Database-01",
    issue: "Service tickets report schema drift in production MySQL for telemetry_rollups.",
    temperature: 48,
    vibration: 1.2,
    movement: 1,
    prediction: "Data loss risk if schema mismatch persists during tonight's batch load.",
    logs: [
      "[db] missing column vibration_peak in telemetry_rollups",
      "[db] ETL failed step 4: unknown column 'movement_state'",
      "[recommendation] align schema and backfill last 1 hour"
    ].join("\n"),
    sqlAction:
      "Alter table telemetry_rollups add column vibration_peak float null, add column movement_state varchar(16) null; then insert a backfill row for Motor-01 with the latest temperature and vibration metrics."
  },
  {
    id: "servo_dual_throttle",
    label: "Servo dual-motor throttle",
    systemId: "Motor-01",
    issue: "Motor-01 thermal derate; throttle servo1 and adjust servo2",
    temperature: 90,
    vibration: 9.2,
    movement: 0,
    prediction: "Auto-throttle per desk-procedures; update servo1 id=1, compensate servo2 id=2",
    logs: [
      "[telemetry] temp=90C vibration=9.2mm/s movement=stalled",
      "[anomaly] heat rising; similar to last week's failure",
      "[safety] auto-throttle before shutdown"
    ].join("\n"),
    sqlAction:
      "mysql update servo_settings set speed per desk-procedures; throttle id=1 to the computed band, boost id=2 if safe, verify both rows."
  }
];

const numberSuffix = () => Math.floor(Date.now() / 1000)
  .toString()
  .slice(-6);

function makeIncidentNumber() {
  return `SIM-${numberSuffix()}`;
}

function asNumber(value: string | number) {
  const num = typeof value === "number" ? value : Number(value);
  return Number.isFinite(num) ? num : 0;
}

function extractRecord(entry: WebhookEvent) {
  if (entry.record && typeof entry.record === "object") return entry.record;
  const payload = entry.payload;
  if (payload && typeof payload === "object") {
    const result = (payload as { result?: unknown }).result;
    if (result && typeof result === "object") return result as Record<string, unknown>;
    return payload;
  }
  return null;
}

function formatTime(ts?: number) {
  if (!ts) return "just now";
  const date = new Date(ts * 1000);
  return date.toLocaleTimeString(undefined, { hour: "2-digit", minute: "2-digit" });
}

export default function IssueInjector() {
  const [presetId, setPresetId] = useState<string>(PRESETS[0].id);
  const [systemId, setSystemId] = useState(PRESETS[0].systemId);
  const [issue, setIssue] = useState(PRESETS[0].issue);
  const [temperature, setTemperature] = useState(PRESETS[0].temperature);
  const [vibration, setVibration] = useState(PRESETS[0].vibration);
  const [movement, setMovement] = useState(PRESETS[0].movement);
  const [prediction, setPrediction] = useState(PRESETS[0].prediction);
  const [logs, setLogs] = useState(PRESETS[0].logs);
  const [sqlAction, setSqlAction] = useState(PRESETS[0].sqlAction);
  const [incidentNumber, setIncidentNumber] = useState(makeIncidentNumber());
  const [recentEvents, setRecentEvents] = useState<WebhookEvent[]>([]);
  const [status, setStatus] = useState<{ state: "idle" | "sending" | "success" | "error"; message?: string }>({
    state: "idle"
  });
  const [autoRunEnabled, setAutoRunEnabled] = useState(true);
  const [autoRunLoading, setAutoRunLoading] = useState(true);
  const [autoRunError, setAutoRunError] = useState<string | null>(null);
  const [createRemote, setCreateRemote] = useState(false);

  const activePreset = useMemo(() => PRESETS.find((p) => p.id === presetId) ?? PRESETS[0], [presetId]);

  const payload = useMemo(() => {
    const telemetry = [
      `Temperature: ${temperature} C`,
      `Vibration: ${vibration}`,
      `Movement: ${movement ? "moving" : "stalled"}`
    ].join(" | ");
    const descriptionParts = [
      issue,
      `Prediction: ${prediction}`,
      `Telemetry: ${telemetry}`,
      logs.trim() ? `Logs:\n${logs.trim()}` : "",
      sqlAction.trim() ? `SQL action requested: ${sqlAction.trim()}` : ""
    ].filter(Boolean);
    return {
      result: {
        number: incidentNumber,
        short_description: `${systemId} predictive issue`,
        description: descriptionParts.join("\n\n"),
        u_system_id: systemId,
        u_temperature_c: asNumber(temperature),
        u_vibration: asNumber(vibration),
        u_movement: asNumber(movement),
        u_prediction: prediction,
        category: "predictive_maintenance"
      }
    };
  }, [incidentNumber, issue, logs, movement, prediction, sqlAction, systemId, temperature, vibration]);

  const previewText = useMemo(() => JSON.stringify(payload, null, 2), [payload]);

  const loadEvents = useCallback(async () => {
    try {
      const response = await fetch(`${API_BASE}/hooks/servicenow`, { cache: "no-store" });
      if (!response.ok) return;
      const data = (await response.json()) as { events?: WebhookEvent[] };
      if (Array.isArray(data.events)) {
        setRecentEvents(data.events.slice(-8).reverse());
      }
    } catch {
      // best effort only
    }
  }, []);

  const loadAutoRun = useCallback(async () => {
    try {
      setAutoRunLoading(true);
      setAutoRunError(null);
      const response = await fetch(`${API_BASE}/auto-run`, { cache: "no-store" });
      if (!response.ok) {
        throw new Error("Request failed");
      }
      const data = await response.json();
      setAutoRunEnabled(Boolean(data.enabled));
    } catch (err) {
      setAutoRunError(err instanceof Error ? err.message : "Unable to load auto-run status");
    } finally {
      setAutoRunLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadEvents();
    void loadAutoRun();
  }, [loadEvents, loadAutoRun]);

  const applyPreset = useCallback(
    (preset: Preset) => {
      setPresetId(preset.id);
      setSystemId(preset.systemId);
      setIssue(preset.issue);
      setTemperature(preset.temperature);
      setVibration(preset.vibration);
      setMovement(preset.movement);
      setPrediction(preset.prediction);
      setLogs(preset.logs);
      setSqlAction(preset.sqlAction);
      setIncidentNumber(makeIncidentNumber());
    },
    []
  );

  async function toggleAutoRun() {
    const next = !autoRunEnabled;
    setAutoRunLoading(true);
    setAutoRunError(null);
    try {
      const response = await fetch(`${API_BASE}/auto-run`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ enabled: next })
      });
      if (!response.ok) throw new Error("Update failed");
      const data = await response.json();
      setAutoRunEnabled(Boolean(data.enabled));
    } catch (err) {
      setAutoRunError(err instanceof Error ? err.message : "Unable to update auto-run");
    } finally {
      setAutoRunLoading(false);
    }
  }

  async function injectIssue(event?: FormEvent) {
    event?.preventDefault();
    setStatus({ state: "sending", message: "Sending to ServiceNow webhook..." });
    const target = createRemote ? `${API_BASE}/hooks/servicenow/create` : `${API_BASE}/hooks/servicenow`;
    let attemptedRemote = false;
    let lastError = "";
    try {
      attemptedRemote = createRemote;
      const response = await fetch(target, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload)
      });
      if (!response.ok) {
        try {
          const detail = await response.json();
          lastError =
            typeof detail?.error === "string"
              ? detail.error
              : detail?.body
              ? JSON.stringify(detail.body)
              : JSON.stringify(detail);
        } catch {
          // ignore detail parse
        }
        throw new Error(
          `ServiceNow create failed (${response.status})${lastError ? `: ${lastError}` : ""}`
        );
      }
      setStatus({
        state: "success",
        message: createRemote
          ? "Created in ServiceNow and sent to agents."
          : "Issue injected locally. Agents will pick it up automatically."
      });
      setIncidentNumber(makeIncidentNumber());
      void loadEvents();
    } catch (err) {
      if (attemptedRemote) {
        // Graceful fallback: inject locally so demo keeps working.
        try {
          const fallback = await fetch(`${API_BASE}/hooks/servicenow`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(payload)
          });
          if (fallback.ok) {
            setStatus({
              state: "success",
              message: lastError
                ? `ServiceNow create failed (${lastError}), but injected locally for demo.`
                : "ServiceNow create failed, but injected locally for demo."
            });
            setIncidentNumber(makeIncidentNumber());
            void loadEvents();
            return;
          }
        } catch {
          // ignore and surface original error
        }
      }
      setStatus({
        state: "error",
        message: err instanceof Error ? err.message : "Failed to inject issue"
      });
    }
  }

  return (
    <div className="app-shell">
      <header className="top-nav">
        <div className="brand">
          <div className="brand-icon">AI</div>
          <div>
            <strong>Agentic Ops</strong>
            <span>Self-healing demo rig</span>
          </div>
        </div>
        <nav className="nav-links">
          <Link href="/" className="nav-link">
            Multi-Agent
          </Link>
          <Link href="/injector" className="nav-link active">
            Issue Injector
          </Link>
          <Link href="/prompts" className="nav-link">
            Agent Prompts
          </Link>
          <Link href="/mobile" className="nav-link">
            Mobile View
          </Link>
          <Link href="/auto-resolution" className="nav-link">
            Auto Resolution
          </Link>
        </nav>
        <div className="nav-status">
          <span className={`status-pill ${autoRunEnabled ? "ok" : "warn"}`}>
            {autoRunEnabled ? "Auto-run ON" : "Auto-run OFF"}
          </span>
          <div className="nav-meta">
            <span>Webhook -&gt; Agents -&gt; SQL + ServiceNow</span>
            {autoRunError && <span className="text-warn">{autoRunError}</span>}
          </div>
        </div>
      </header>

      <main className="inject-shell">
        <section className="inject-hero">
          <div>
            <p className="inject-eyebrow">Live Demo</p>
            <h1>Inject synthetic incidents with telemetry, logs, and SQL asks.</h1>
            <p>
              Fire dummy events into the ServiceNow webhook, let the Supervisor -&gt; Researcher -&gt; Synthesizer -&gt; Executor -&gt;
              Reviewer pipeline auto-run, write into MySQL, and update the incident.
            </p>
            <div className="inject-presets" aria-label="Issue presets">
              {PRESETS.map((preset) => (
                <button
                  key={preset.id}
                  type="button"
                  className={`inject-pill ${presetId === preset.id ? "is-active" : ""}`}
                  onClick={() => applyPreset(preset)}
                >
                  {preset.label}
                </button>
              ))}
            </div>
          </div>
          <div className="inject-actions">
            <button
              type="button"
              className="secondary"
              onClick={toggleAutoRun}
              disabled={autoRunLoading}
            >
              {autoRunEnabled ? "Pause auto-run" : "Enable auto-run"}
            </button>
            <button type="button" className="primary" onClick={() => void loadEvents()}>
              Refresh webhooks
            </button>
          </div>
        </section>

        <section className="inject-grid">
          <form className="inject-card" onSubmit={injectIssue}>
            <div className="inject-card-header">
              <div>
                <p className="inject-eyebrow">Compose Incident</p>
                <h2>Telemetry + SQL remediation</h2>
                <p className="inject-subtext">
                  Sends a ServiceNow-style payload. The MySQL request lives in the description so the Executor can act.
                </p>
              </div>
              <div className="inject-meta">
                <span>Incident</span>
                <strong>{incidentNumber}</strong>
              </div>
            </div>

            <div className="inject-grid-fields">
              <label className="inject-field">
                <span>System ID</span>
                <input
                  type="text"
                  value={systemId}
                  onChange={(e) => setSystemId(e.target.value)}
                  required
                />
              </label>
              <label className="inject-field">
                <span>Prediction Window</span>
                <input
                  type="text"
                  value={prediction}
                  onChange={(e) => setPrediction(e.target.value)}
                  required
                />
              </label>
              <label className="inject-field">
                <span>Temperature (C)</span>
                <input
                  type="number"
                  step="0.1"
                  value={temperature}
                  onChange={(e) => setTemperature(asNumber(e.target.value))}
                  required
                />
              </label>
              <label className="inject-field">
                <span>Vibration</span>
                <input
                  type="number"
                  step="0.1"
                  value={vibration}
                  onChange={(e) => setVibration(asNumber(e.target.value))}
                  required
                />
              </label>
              <label className="inject-field">
                <span>Movement (1 = moving, 0 = stalled)</span>
                <input
                  type="number"
                  min="0"
                  max="1"
                  value={movement}
                  onChange={(e) => setMovement(asNumber(e.target.value))}
                  required
                />
              </label>
            </div>

            <label className="inject-field">
              <span>Issue summary</span>
              <textarea
                value={issue}
                onChange={(e) => setIssue(e.target.value)}
                rows={3}
                required
              />
            </label>

            <label className="inject-toggle">
              <input
                type="checkbox"
                checked={createRemote}
                onChange={(e) => setCreateRemote(e.target.checked)}
              />
              Create incident in ServiceNow (if credentials are configured). Leave off to inject locally for auto-run.
            </label>

            <label className="inject-field">
              <span>Logs / telemetry</span>
              <textarea
                value={logs}
                onChange={(e) => setLogs(e.target.value)}
                rows={4}
              />
            </label>

            <label className="inject-field">
              <span>SQL remediation ask</span>
              <textarea
                value={sqlAction}
                onChange={(e) => setSqlAction(e.target.value)}
                rows={3}
              />
            </label>

            <div className="inject-footer">
              <div className={`inject-status ${status.state}`}>
                {status.state === "idle" && "Ready to inject"}
                {status.state === "sending" && "Sending to webhook..."}
                {status.state === "success" && status.message}
                {status.state === "error" && status.message}
              </div>
              <div className="inject-actions">
                <button type="button" className="secondary" onClick={() => setIncidentNumber(makeIncidentNumber())}>
                  New incident ID
                </button>
                <button type="submit" className="primary" disabled={status.state === "sending"}>
                  Inject Issue
                </button>
              </div>
            </div>
          </form>

          <div className="inject-side">
            <div className="inject-card">
              <div className="inject-card-header">
                <div>
                  <p className="inject-eyebrow">Payload Preview</p>
                  <h2>ServiceNow webhook body</h2>
                  <p className="inject-subtext">
                    Agents will parse the SQL ask from the description and run it via MySQL MCP, then update ServiceNow.
                  </p>
                </div>
                <div className={`status-pill ${autoRunEnabled ? "ok" : "warn"}`}>
                  {autoRunEnabled ? "Auto-run enabled" : "Auto-run paused"}
                </div>
              </div>
              <pre className="inject-preview" aria-label="Webhook payload preview">
{previewText}
              </pre>
            </div>

            <div className="inject-card">
              <div className="inject-card-header">
                <div>
                  <p className="inject-eyebrow">Recent Webhook Events</p>
                  <h2>What the agents received</h2>
                </div>
                <button type="button" className="secondary" onClick={() => void loadEvents()}>
                  Refresh
                </button>
              </div>
              <div className="inject-events">
                {recentEvents.length === 0 && <p className="inject-subtext">No webhook calls yet.</p>}
                {recentEvents.map((entry, idx) => {
                  const record = extractRecord(entry) || {};
                  const number = (record.number as string) || `#${idx + 1}`;
                  const short = (record.short_description as string) || "Synthetic payload";
                  const desc = (record.description as string) || "";
                  return (
                    <div key={`${number}-${idx}`} className="inject-event">
                      <div>
                        <strong>{number}</strong>
                        <p>{short}</p>
                        {desc && <small>{desc.slice(0, 120)}{desc.length > 120 ? "..." : ""}</small>}
                      </div>
                      <div className="inject-event-meta">
                        <span>{formatTime(entry.received_at)}</span>
                        {entry.auto_run_client_id && <span className="status-pill ok">Auto-run</span>}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}
