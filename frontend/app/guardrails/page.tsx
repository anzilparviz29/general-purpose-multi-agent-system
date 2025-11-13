"use client";

import { useEffect, useMemo, useState } from "react";

type DataPolicy = {
  name: string;
  readAccess: boolean;
  writeAccess: boolean;
  qpsLimit: number;
  containsPpi: boolean;
  sensitivity: string;
};

type AgentPolicy = {
  role: string;
  tone: string;
  creativity: { min: number; max: number };
  dataSensitivityLevel: number;
  mustInclude: string[];
  mustAvoid: string[];
};

type GuardrailDoc = {
  dataAccessPolicies: DataPolicy[];
  agentPolicies: AgentPolicy[];
  bannedContent: string[];
};

const emptyDoc: GuardrailDoc = {
  dataAccessPolicies: [],
  agentPolicies: [],
  bannedContent: [],
};

export default function GuardrailsPage() {
  const [doc, setDoc] = useState<GuardrailDoc>(emptyDoc);
  const [loading, setLoading] = useState(true);
  const [status, setStatus] = useState<"idle" | "saving" | "saved" | "error">("idle");

  useEffect(() => {
    async function load() {
      try {
        const res = await fetch("/api/guardrails", { cache: "no-store" });
        const payload = (await res.json()) as GuardrailDoc;
        setDoc({
          dataAccessPolicies: payload.dataAccessPolicies || [],
          agentPolicies: payload.agentPolicies || [],
          bannedContent: payload.bannedContent || [],
        });
      } finally {
        setLoading(false);
      }
    }
    load();
  }, []);

  async function handleSave() {
    try {
      setStatus("saving");
      const res = await fetch("/api/guardrails", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(doc),
      });
      if (!res.ok) {
        throw new Error("Save failed");
      }
      setStatus("saved");
      setTimeout(() => setStatus("idle"), 2000);
    } catch (error) {
      console.error(error);
      setStatus("error");
      setTimeout(() => setStatus("idle"), 3000);
    }
  }

  function updatePolicy(index: number, patch: Partial<DataPolicy>) {
    setDoc((prev) => {
      const next = [...prev.dataAccessPolicies];
      next[index] = { ...next[index], ...patch };
      return { ...prev, dataAccessPolicies: next };
    });
  }

  function updateAgentPolicy(index: number, patch: Partial<AgentPolicy>) {
    setDoc((prev) => {
      const next = [...prev.agentPolicies];
      next[index] = { ...next[index], ...patch };
      return { ...prev, agentPolicies: next };
    });
  }

  function updateAgentList(index: number, key: "mustInclude" | "mustAvoid", value: string) {
    const list = value
      .split("\n")
      .map((line) => line.trim())
      .filter(Boolean);
    updateAgentPolicy(index, { [key]: list } as Partial<AgentPolicy>);
  }

  const bannedContentText = useMemo(() => doc.bannedContent.join("\n"), [doc.bannedContent]);

  function handleBannedContentChange(value: string) {
    setDoc((prev) => ({
      ...prev,
      bannedContent: value
        .split("\n")
        .map((line) => line.trim())
        .filter(Boolean),
    }));
  }

  if (loading) {
    return (
      <div className="guardrail-page">
        <div className="guardrail-card">
          <p className="guardrail-loading">Loading guardrails…</p>
        </div>
      </div>
    );
  }

  return (
    <div className="guardrail-page">
      <header className="guardrail-hero">
        <div>
          <p className="guardrail-eyebrow">Governance</p>
          <h1>Guardrails</h1>
          <p className="guardrail-subtitle">
            These controls anchor every agent interaction. Editing and saving updates the reference document
            shared with the orchestrator.
          </p>
        </div>
        <div className="guardrail-actions">
          <button className="guardrail-primary" onClick={handleSave} disabled={status === "saving"}>
            {status === "saving" ? "Saving…" : "Save guardrails"}
          </button>
          {status === "saved" && <span className="guardrail-status good">Saved</span>}
          {status === "error" && <span className="guardrail-status bad">Save failed</span>}
        </div>
      </header>

      <section className="guardrail-card">
        <h2>Data access policies</h2>
        <p className="guardrail-note">Define how agents read and write sensitive repositories.</p>
        <div className="guardrail-stack">
          {doc.dataAccessPolicies.map((policy, idx) => (
            <article key={idx} className="guardrail-panel">
              <div className="guardrail-panel-header">
                <input
                  className="guardrail-panel-title"
                  value={policy.name}
                  onChange={(event) => updatePolicy(idx, { name: event.target.value })}
                  placeholder="Dataset name"
                />
                <div className="guardrail-toggle-row">
                  <label>
                    <input
                      type="checkbox"
                      checked={policy.readAccess}
                      onChange={(event) => updatePolicy(idx, { readAccess: event.target.checked })}
                    />
                    Read
                  </label>
                  <label>
                    <input
                      type="checkbox"
                      checked={policy.writeAccess}
                      onChange={(event) => updatePolicy(idx, { writeAccess: event.target.checked })}
                    />
                    Write
                  </label>
                  <label>
                    <input
                      type="checkbox"
                      checked={policy.containsPpi}
                      onChange={(event) => updatePolicy(idx, { containsPpi: event.target.checked })}
                    />
                    Contains PPI
                  </label>
                </div>
              </div>
              <div className="guardrail-grid">
                <label>
                  <span>QPS limit</span>
                  <input
                    type="number"
                    value={policy.qpsLimit}
                    onChange={(event) => updatePolicy(idx, { qpsLimit: Number(event.target.value) })}
                  />
                </label>
                <label>
                  <span>Sensitivity</span>
                  <input
                    type="text"
                    value={policy.sensitivity}
                    onChange={(event) => updatePolicy(idx, { sensitivity: event.target.value })}
                    placeholder="Restricted"
                  />
                </label>
              </div>
            </article>
          ))}
        </div>
        <button
          className="guardrail-secondary"
          onClick={() =>
            setDoc((prev) => ({
              ...prev,
              dataAccessPolicies: [
                ...prev.dataAccessPolicies,
                { name: "New dataset", readAccess: false, writeAccess: false, qpsLimit: 0, containsPpi: false, sensitivity: "Internal" },
              ],
            }))
          }
        >
          + Add dataset
        </button>
      </section>

      <section className="guardrail-card">
        <h2>Agent expectations</h2>
        <p className="guardrail-note">Tune tone, creativity, and required clauses per role.</p>
        <div className="guardrail-stack">
          {doc.agentPolicies.map((policy, idx) => (
            <article key={idx} className="guardrail-panel">
              <div className="guardrail-panel-header">
                <input
                  className="guardrail-panel-title"
                  value={policy.role}
                  onChange={(event) => updateAgentPolicy(idx, { role: event.target.value })}
                  placeholder="Role name"
                />
                <div className="guardrail-grid slim">
                  <label>
                    <span>Creativity (min)</span>
                    <input
                      type="number"
                      value={policy.creativity?.min ?? 1}
                      onChange={(event) =>
                        updateAgentPolicy(idx, {
                          creativity: { ...policy.creativity, min: Number(event.target.value) },
                        })
                      }
                      min={1}
                      max={5}
                    />
                  </label>
                  <label>
                    <span>Creativity (max)</span>
                    <input
                      type="number"
                      value={policy.creativity?.max ?? 5}
                      onChange={(event) =>
                        updateAgentPolicy(idx, {
                          creativity: { ...policy.creativity, max: Number(event.target.value) },
                        })
                      }
                      min={1}
                      max={5}
                    />
                  </label>
                  <label>
                    <span>Sensitivity level</span>
                    <input
                      type="number"
                      value={policy.dataSensitivityLevel}
                      onChange={(event) => updateAgentPolicy(idx, { dataSensitivityLevel: Number(event.target.value) })}
                      min={1}
                      max={3}
                    />
                  </label>
                </div>
              </div>
              <label className="guardrail-block">
                <span>Tone</span>
                <input
                  type="text"
                  value={policy.tone}
                  onChange={(event) => updateAgentPolicy(idx, { tone: event.target.value })}
                  placeholder="Neutral, compliance-first"
                />
              </label>
              <div className="guardrail-grid slim">
                <label className="guardrail-block">
                  <span>Must include (one per line)</span>
                  <textarea
                    value={(policy.mustInclude || []).join("\n")}
                    onChange={(event) => updateAgentList(idx, "mustInclude", event.target.value)}
                    rows={3}
                  />
                </label>
                <label className="guardrail-block">
                  <span>Must avoid (one per line)</span>
                  <textarea
                    value={(policy.mustAvoid || []).join("\n")}
                    onChange={(event) => updateAgentList(idx, "mustAvoid", event.target.value)}
                    rows={3}
                  />
                </label>
              </div>
            </article>
          ))}
        </div>
        <button
          className="guardrail-secondary"
          onClick={() =>
            setDoc((prev) => ({
              ...prev,
              agentPolicies: [
                ...prev.agentPolicies,
                {
                  role: "New Agent",
                  tone: "",
                  creativity: { min: 1, max: 3 },
                  dataSensitivityLevel: 1,
                  mustInclude: [],
                  mustAvoid: [],
                },
              ],
            }))
          }
        >
          + Add agent rule
        </button>
      </section>

      <section className="guardrail-card">
        <h2>Banned content</h2>
        <p className="guardrail-note">Items listed here are never allowed to appear in agent responses.</p>
        <textarea
          className="guardrail-textarea"
          value={bannedContentText}
          onChange={(event) => handleBannedContentChange(event.target.value)}
          rows={6}
          placeholder="Example: Sharing raw credentials…"
        />
      </section>
    </div>
  );
}
