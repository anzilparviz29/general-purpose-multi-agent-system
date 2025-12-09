"use client";

import { useMemo, useState } from "react";
import { AgentStatusPanel } from "../components/agent-status-panel";
import type { AgentEvent, RunResponse } from "../lib/agent-types";

const API_BASE =
  process.env.NEXT_PUBLIC_API_BASE?.replace(/\/$/, "") || "/api/orchestrator";

const TOOLBOX = [
  { id: "file", label: "Project File", description: "Add a CSV/JSON/Excel file" },
  { id: "api", label: "HTTP API", description: "Snapshot a REST endpoint" },
  { id: "mysql", label: "MySQL", description: "Preview a MySQL query" }
];

type ToolInstance = {
  id: string;
  instanceId: string;
  label: string;
  config: Record<string, string>;
};

export default function BuilderPage() {
  const [projectPath, setProjectPath] = useState("");
  const [prompt, setPrompt] = useState("");
  const [instructions, setInstructions] = useState("");
  const [selectedTools, setSelectedTools] = useState<ToolInstance[]>([]);
  const [dragOverToolbox, setDragOverToolbox] = useState<string | null>(null);
  const [dragOverCanvas, setDragOverCanvas] = useState(false);
  const [dryRun, setDryRun] = useState(true);
  const [skipTests, setSkipTests] = useState(true);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<any>(null);
  const [events, setEvents] = useState<AgentEvent[]>([]);
  const [sharedState, setSharedState] = useState<Record<string, unknown> | null>(
    null
  );

  const fileResources = useMemo(
    () =>
      selectedTools
        .filter((tool) => tool.id === "file")
        .map((tool) => tool.config.path)
        .filter(Boolean),
    [selectedTools]
  );

  const apiResources = useMemo(
    () =>
      selectedTools
        .filter((tool) => tool.id === "api")
        .map((tool) => {
          const base = tool.config.url?.trim();
          if (!base) return null;
          const pieces = [base];
          if (tool.config.bearer) {
            pieces.push(`bearer:${tool.config.bearer}`);
          }
          if (tool.config.headerName && tool.config.headerEnv) {
            pieces.push(`header:${tool.config.headerName}=${tool.config.headerEnv}`);
          }
          return pieces.join(" | ");
        })
        .filter(Boolean) as string[],
    [selectedTools]
  );

  const dbResources = useMemo(
    () =>
      selectedTools
        .filter((tool) => tool.id === "mysql")
        .map((tool) => {
          const label = tool.config.label?.trim() || "MySQL";
          const env = tool.config.env?.trim();
          const query = tool.config.query?.trim() || "SELECT 1";
          if (!env) return null;
          return `${label} | env:${env} | query:${query}`;
        })
        .filter(Boolean) as string[],
    [selectedTools]
  );

  function handleProjectDrop(event: React.DragEvent<HTMLDivElement>) {
    event.preventDefault();
    setDragOverCanvas(false);
    const items = event.dataTransfer.items;
    if (items) {
      for (let i = 0; i < items.length; i += 1) {
        const item = items[i];
        if (item.kind === "file") {
          const file = item.getAsFile();
          if (file) {
            setProjectPath((prev) => prev || file.name);
            break;
          }
        } else if (item.kind === "string") {
          item.getAsString((str) => {
            if (str && !projectPath) {
              setProjectPath(str.trim());
            }
          });
        }
      }
    }
  }

  function handleToolDragStart(event: React.DragEvent<HTMLDivElement>, toolId: string) {
    event.dataTransfer.setData("application/x-tool", toolId);
    setDragOverToolbox(toolId);
  }

  function handleCanvasDrop(event: React.DragEvent<HTMLDivElement>) {
    event.preventDefault();
    setDragOverCanvas(false);
    const toolId = event.dataTransfer.getData("application/x-tool");
    setDragOverToolbox(null);
    if (!toolId) return;
    const template = TOOLBOX.find((tool) => tool.id === toolId);
    if (!template) return;
    const instance: ToolInstance = {
      id: template.id,
      instanceId: `${toolId}-${Date.now()}`,
      label: template.label,
      config: {}
    };
    setSelectedTools((prev) => [...prev, instance]);
  }

  function updateTool(instanceId: string, patch: Record<string, string>) {
    setSelectedTools((prev) =>
      prev.map((tool) =>
        tool.instanceId === instanceId ? { ...tool, config: { ...tool.config, ...patch } } : tool
      )
    );
  }

  function removeTool(instanceId: string) {
    setSelectedTools((prev) => prev.filter((tool) => tool.instanceId !== instanceId));
  }

  async function runOrchestrator() {
    setLoading(true);
    setError(null);
    setResult(null);
    setEvents([]);
    setSharedState(null);
    try {
      const payload = {
        question: prompt.trim() || null,
        instructions: instructions.trim() || null,
        project_path: projectPath.trim() || null,
        file_paths: fileResources,
        api_endpoints: apiResources,
        db_connections: dbResources,
        dry_run: dryRun,
        skip_tests: skipTests
      };
      const response = await fetch(`${API_BASE}/run`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload)
      });
      const ct = response.headers.get("content-type") || "";
      if (!ct.includes("application/json")) {
        const text = await response.text();
        throw new Error(`HTTP ${response.status} ${response.statusText}: ${text.slice(0, 180)}`);
      }
      const data = (await response.json()) as RunResponse & {
        resources?: {
          files?: Array<Record<string, unknown>>;
          apis?: Array<Record<string, unknown>>;
          databases?: Array<Record<string, unknown>>;
        };
      };
      if (!response.ok || data.success === false) {
        throw new Error(data.error || "Request failed");
      }
      setEvents(data.events ?? []);
      setSharedState(data.shared_state ?? null);
      setResult(data);
    } catch (err) {
      const message = err instanceof Error ? err.message : "Unexpected error";
      setError(message);
    } finally {
      setLoading(false);
    }
  }

  const statusLabel = loading
    ? "Running…"
    : sharedState
      ? "Run complete"
      : "Awaiting run";

  return (
    <main className="builder">
      <div className="builder-column">
        <section
          className="builder-card drop-zone"
          onDragOver={(event) => {
            event.preventDefault();
            setDragOverCanvas(true);
          }}
          onDragLeave={() => setDragOverCanvas(false)}
          onDrop={handleProjectDrop}
        >
          <h2>Project</h2>
          <p>Drag a folder or type the base path. (Browsers only expose names, so you may still need to type.)</p>
          <input
            type="text"
            value={projectPath}
            onChange={(event) => setProjectPath(event.target.value)}
            placeholder="/Users/me/repos/sample-project"
          />
          <div className={`drop-hint ${dragOverCanvas ? "active" : ""}`}>Drop here</div>
        </section>

        <section className="builder-card">
          <h2>Prompt</h2>
          <textarea
            rows={8}
            value={prompt}
            onChange={(event) => setPrompt(event.target.value)}
            placeholder="Explain how the agents should assist this project."
          />
          <h3>Shared instructions</h3>
          <textarea
            rows={4}
            value={instructions}
            onChange={(event) => setInstructions(event.target.value)}
            placeholder="Constraints, stakeholders, success metrics..."
          />
        </section>
      </div>

      <div className="builder-column">
        <section className="builder-card toolbox">
          <h2>Available Tools</h2>
          <p>Drag a tile into the workspace to configure it.</p>
          <div className="tool-list">
            {TOOLBOX.map((tool) => (
              <div
                key={tool.id}
                className={`tool-tile ${dragOverToolbox === tool.id ? "dragging" : ""}`}
                draggable
                onDragStart={(event) => handleToolDragStart(event, tool.id)}
                onDragEnd={() => setDragOverToolbox(null)}
              >
                <strong>{tool.label}</strong>
                <span>{tool.description}</span>
              </div>
            ))}
          </div>
        </section>

        <section
          className="builder-card canvas"
          onDragOver={(event) => {
            event.preventDefault();
            setDragOverCanvas(true);
          }}
          onDragLeave={() => setDragOverCanvas(false)}
          onDrop={handleCanvasDrop}
        >
          <h2>Workspace</h2>
          {selectedTools.length === 0 ? (
            <p className="empty">Drag tools here. Configure each and run the orchestrator.</p>
          ) : (
            <div className="tool-configs">
              {selectedTools.map((tool) => (
                <div key={tool.instanceId} className="tool-config">
                  <header>
                    <strong>{tool.label}</strong>
                    <button type="button" onClick={() => removeTool(tool.instanceId)}>Remove</button>
                  </header>
                  {tool.id === "file" && (
                    <label>
                      File path (relative to project)
                      <input
                        type="text"
                        value={tool.config.path || ""}
                        onChange={(event) => updateTool(tool.instanceId, { path: event.target.value })}
                        placeholder="data/report.xlsx"
                      />
                    </label>
                  )}
                  {tool.id === "api" && (
                    <div className="grid">
                      <label>
                        Endpoint URL
                        <input
                          type="text"
                          value={tool.config.url || ""}
                          onChange={(event) => updateTool(tool.instanceId, { url: event.target.value })}
                          placeholder="https://api.example.com/data"
                        />
                      </label>
                      <label>
                        Bearer token env (optional)
                        <input
                          type="text"
                          value={tool.config.bearer || ""}
                          onChange={(event) => updateTool(tool.instanceId, { bearer: event.target.value })}
                          placeholder="MY_TOKEN_ENV"
                        />
                      </label>
                      <label>
                        Header name
                        <input
                          type="text"
                          value={tool.config.headerName || ""}
                          onChange={(event) => updateTool(tool.instanceId, { headerName: event.target.value })}
                          placeholder="X-Api-Key"
                        />
                      </label>
                      <label>
                        Header env value
                        <input
                          type="text"
                          value={tool.config.headerEnv || ""}
                          onChange={(event) => updateTool(tool.instanceId, { headerEnv: event.target.value })}
                          placeholder="API_KEY_ENV"
                        />
                      </label>
                    </div>
                  )}
                  {tool.id === "mysql" && (
                    <div className="grid">
                      <label>
                        Label
                        <input
                          type="text"
                          value={tool.config.label || ""}
                          onChange={(event) => updateTool(tool.instanceId, { label: event.target.value })}
                          placeholder="Inventory"
                        />
                      </label>
                      <label>
                        Env var containing MySQL URL
                        <input
                          type="text"
                          value={tool.config.env || ""}
                          onChange={(event) => updateTool(tool.instanceId, { env: event.target.value })}
                          placeholder="INVENTORY_DB_URL"
                        />
                      </label>
                      <label className="full">
                        Query (read-only)
                        <textarea
                          rows={3}
                          value={tool.config.query || ""}
                          onChange={(event) => updateTool(tool.instanceId, { query: event.target.value })}
                          placeholder="SELECT name, stock FROM items LIMIT 20"
                        />
                      </label>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </section>
      </div>

      <div className="builder-column">
        <section className="builder-card">
          <h2>Run Orchestrator</h2>
          <div className="controls">
            <label className="switch">
              <input type="checkbox" checked={dryRun} onChange={(event) => setDryRun(event.target.checked)} />
              <span>Use mock mode</span>
            </label>
            <label className="switch">
              <input type="checkbox" checked={skipTests} onChange={(event) => setSkipTests(event.target.checked)} />
              <span>Skip self-tests</span>
            </label>
            <button type="button" onClick={runOrchestrator} disabled={loading}>
              {loading ? "Running…" : "Run"}
            </button>
          </div>
          {error && <p className="error">Error: {error}</p>}
          {result && (
            <div className="workspace-result">
              <p>
                <strong>Trace ID:</strong> {result.shared_state?.trace_id ?? "–"}
              </p>
              <p>
                <strong>Files:</strong> {result.resources?.files?.length ?? 0}
              </p>
              <p>
                <strong>APIs:</strong> {result.resources?.apis?.length ?? 0}
              </p>
              <p>
                <strong>DBs:</strong> {result.resources?.databases?.length ?? 0}
              </p>
            </div>
          )}
        </section>

        <section className="builder-card">
          <h2>Preview</h2>
          <div className="preview">
            <p>
              <strong>Project path:</strong> {projectPath || "–"}
            </p>
            <p>
              <strong>Prompt:</strong> {prompt ? `${prompt.slice(0, 80)}${prompt.length > 80 ? "…" : ""}` : "–"}
            </p>
            <p>
              <strong>Files:</strong> {fileResources.length || "–"}
            </p>
            <p>
              <strong>APIs:</strong> {apiResources.length || "–"}
            </p>
            <p>
              <strong>DBs:</strong> {dbResources.length || "–"}
            </p>
          </div>
        </section>
      </div>

      <div className="builder-agent-console">
        <AgentStatusPanel
          events={events}
          sharedState={sharedState}
          title="Builder Multi-Agent Execution"
          subtitle="Track Supervisor ➜ Reviewer interactions for the current project run."
          statusLabel={statusLabel}
        />
      </div>
    </main>
  );
}
