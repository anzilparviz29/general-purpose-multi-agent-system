"use client";

import { FormEvent, useMemo, useState } from "react";

const API_BASE =
  process.env.NEXT_PUBLIC_API_BASE?.replace(/\/$/, "") || "/api/orchestrator";

export default function Workspace() {
  const [question, setQuestion] = useState("");
  const [instructions, setInstructions] = useState("");
  const [projectPath, setProjectPath] = useState("");
  const [filePaths, setFilePaths] = useState("");
  const [apiEndpoints, setApiEndpoints] = useState("");
  const [dbSpecs, setDbSpecs] = useState("");
  const [dryRun, setDryRun] = useState(true);
  const [skipTests, setSkipTests] = useState(true);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<any>(null);

  const parsedFiles = useMemo(
    () =>
      filePaths
        .split(/\n+/)
        .map((file) => file.trim())
        .filter(Boolean),
    [filePaths]
  );

  const parsedApis = useMemo(
    () =>
      apiEndpoints
        .split(/\n+/)
        .map((val) => val.trim())
        .filter(Boolean),
    [apiEndpoints]
  );

  const parsedDbs = useMemo(
    () =>
      dbSpecs
        .split(/\n+/)
        .map((val) => val.trim())
        .filter(Boolean),
    [dbSpecs]
  );

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setLoading(true);
    setResult(null);
    try {
      const payload = {
        question: question.trim() || null,
        instructions: instructions.trim() || null,
        project_path: projectPath.trim() || null,
        file_paths: parsedFiles,
        api_endpoints: parsedApis,
        db_connections: parsedDbs,
        dry_run: dryRun,
        skip_tests: skipTests
      };
      const resp = await fetch(`${API_BASE}/run`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify(payload)
      });
      const ct = resp.headers.get("content-type") || "";
      if (!ct.includes("application/json")) {
        const text = await resp.text();
        throw new Error(`HTTP ${resp.status} ${resp.statusText}: ${text.slice(0, 180)}`);
      }
      const data = await resp.json();
      if (!resp.ok || data.success === false) {
        throw new Error(data.error || "Request failed");
      }
      setResult(data);
    } catch (err) {
      const message = err instanceof Error ? err.message : "Unexpected error";
      setError(message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="app">
      <section className="card">
        <h2>Project Workspace</h2>
        <p className="section-subtitle">
          Describe your project, point to local files or APIs, and let the agents ingest the context before running.
        </p>
        <form className="workspace-form" onSubmit={handleSubmit}>
          <label>
            Project path (optional)
            <input
              type="text"
              value={projectPath}
              onChange={(event) => setProjectPath(event.target.value)}
              placeholder="/Users/me/repos/sample-project"
            />
          </label>

          <label>
            Prompt / objective for the agents
            <textarea
              rows={4}
              value={question}
              onChange={(event) => setQuestion(event.target.value)}
              placeholder="Outline how the agents should assist this project."
            />
          </label>

          <label>
            Additional instructions shared with every agent
            <textarea
              rows={3}
              value={instructions}
              onChange={(event) => setInstructions(event.target.value)}
              placeholder="Mention constraints, stakeholders, or success metrics."
            />
          </label>

          <label>
            File paths to ingest (one per line)
            <textarea
              rows={4}
              value={filePaths}
              onChange={(event) => setFilePaths(event.target.value)}
              placeholder={`src/config.yaml\nnotebooks/analysis.csv`}
            />
          </label>

          <label>
            API endpoints to snapshot (one per line)
            <textarea
              rows={4}
              value={apiEndpoints}
              onChange={(event) => setApiEndpoints(event.target.value)}
              placeholder={`https://api.example.com/data.json\nhttps://api.example.com/secure | bearer:MY_TOKEN_ENV`}
            />
          </label>

          <label>
            Database previews (MySQL, one per line)
            <textarea
              rows={4}
              value={dbSpecs}
              onChange={(event) => setDbSpecs(event.target.value)}
              placeholder={`Inventory DB | env:INVENTORY_DB_URL | query:SELECT name, stock FROM items LIMIT 5`}
            />
          </label>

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
            <button type="submit" disabled={loading}>
              {loading ? "Running…" : "Run orchestrator"}
            </button>
          </div>
        </form>
        {error && <p className="error">Error: {error}</p>}
        {result && (
          <div className="workspace-result">
            <p>
              <strong>Trace ID:</strong> {result.shared_state?.trace_id ?? "–"}
            </p>
            <p>
              <strong>Files loaded:</strong> {result.resources?.files?.length ?? 0}
            </p>
            <p>
              <strong>APIs queried:</strong> {result.resources?.apis?.length ?? 0}
            </p>
            <p>
              <strong>DB previews:</strong> {result.resources?.databases?.length ?? 0}
            </p>
          </div>
        )}
      </section>
    </main>
  );
}
