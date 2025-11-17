"use client";

import { useEffect, useState } from "react";
import Link from "next/link";

type RoleOverride = {
  prompt?: string;
  schema?: Record<string, unknown>;
  temperature?: number;
  max_output_tokens?: number;
};

type ProjectConfigDoc = {
  name?: string;
  charter?: string;
  roles: Record<string, RoleOverride>;
  dag?: Record<string, unknown>;
  [key: string]: unknown;
};

const ROLE_ORDER = ["Planner", "Researcher", "Synthesizer", "Executor", "Reviewer"] as const;

const ROLE_SUMMARY: Record<(typeof ROLE_ORDER)[number], string> = {
  Planner: "Break the objective into sequenced steps and decide whether research is required.",
  Researcher: "Collect concise, citable insights that unblock downstream agents.",
  Synthesizer: "Blend the plan and research into a cohesive draft with structure.",
  Executor: "Ship the final response, cite sources, and enumerate follow-up actions.",
  Reviewer: "Audit for policy, correctness, and stakeholder impact before approval.",
};

const helperText =
  "Use this field to append extra instructions to the base system prompt for the role. Leave blank to keep the default behavior.";

export default function AgentPromptsPage() {
  const [config, setConfig] = useState<ProjectConfigDoc | null>(null);
  const [loading, setLoading] = useState(true);
  const [status, setStatus] = useState<"idle" | "saving" | "saved" | "error">("idle");
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      try {
        setLoading(true);
        setError(null);
        const response = await fetch("/api/project-config", { cache: "no-store" });
        if (!response.ok) {
          throw new Error("Request failed");
        }
        const data = await response.json();
        if (!cancelled) {
          setConfig({
            ...data,
            name: data.name ?? "General Purpose Starter",
            charter: data.charter ?? "",
            roles: data.roles && typeof data.roles === "object" ? data.roles : {},
            dag: data.dag ?? data.transitions ?? {},
          });
        }
      } catch (err) {
        if (!cancelled) {
          setError("Unable to load prompts");
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }
    load();
    return () => {
      cancelled = true;
    };
  }, []);

  function updatePrompt(role: (typeof ROLE_ORDER)[number], value: string) {
    setConfig((prev) => {
      if (!prev) return prev;
      const roles = { ...(prev.roles || {}) };
      roles[role] = { ...(roles[role] || {}), prompt: value };
      return { ...prev, roles };
    });
  }

  function clearPrompt(role: (typeof ROLE_ORDER)[number]) {
    setConfig((prev) => {
      if (!prev) return prev;
      const roles = { ...(prev.roles || {}) };
      if (!roles[role]) {
        return prev;
      }
      const nextRole = { ...roles[role] };
      delete nextRole.prompt;
      if (Object.keys(nextRole).length === 0) {
        delete roles[role];
      } else {
        roles[role] = nextRole;
      }
      return { ...prev, roles };
    });
  }

  async function handleSave() {
    if (!config) return;
    try {
      setStatus("saving");
      setError(null);
      const response = await fetch("/api/project-config", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(config),
      });
      if (!response.ok) {
        throw new Error("Save failed");
      }
      setStatus("saved");
      setTimeout(() => setStatus("idle"), 2000);
    } catch (err) {
      setStatus("error");
      setError(err instanceof Error ? err.message : "Failed to save prompts");
      setTimeout(() => setStatus("idle"), 3000);
    }
  }

  if (!config) {
    if (loading) {
      return (
        <div className="prompt-page">
          <div className="prompt-card">
            <p className="prompt-loading">Loading agent prompts…</p>
          </div>
        </div>
      );
    }
    return (
      <div className="prompt-page">
        <div className="prompt-card">
          <p className="prompt-loading">{error || "Unable to load prompts."}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="prompt-page">
      <header className="prompt-hero">
        <div className="prompt-hero-copy">
          <p className="prompt-eyebrow">Agent configuration</p>
          <h1>Agent Prompts</h1>
          <p>
            Tailor the guidance appended to each agent’s base system prompt. These overrides persist to
            <code>config/project_default.json</code> so the orchestrator picks them up immediately.
          </p>
        </div>
        <div className="prompt-hero-actions">
          <Link className="prompt-secondary" href="/">
            ← Back to console
          </Link>
          <button className="prompt-primary" onClick={handleSave} disabled={status === "saving"}>
            {status === "saving" ? "Saving…" : "Save prompts"}
          </button>
          {status === "saved" && <span className="prompt-status good">Saved</span>}
          {status === "error" && <span className="prompt-status bad">Save failed</span>}
        </div>
      </header>

      {error && <p className="prompt-error">{error}</p>}

      <div className="prompt-grid">
        {ROLE_ORDER.map((role) => {
          const current = config.roles?.[role]?.prompt ?? "";
          return (
            <article key={role} className="prompt-card">
              <header className="prompt-card-header">
                <div>
                  <p className="prompt-card-eyebrow">{role}</p>
                  <h2>{role} prompt</h2>
                </div>
                <p className="prompt-summary">{ROLE_SUMMARY[role]}</p>
              </header>
              <p className="prompt-helper">{helperText}</p>
              <textarea
                rows={6}
                value={current}
                onChange={(event) => updatePrompt(role, event.target.value)}
                placeholder="Add clarifying instructions, tone, or domain context…"
              />
              <div className="prompt-card-actions">
                <button type="button" onClick={() => clearPrompt(role)} className="prompt-link">
                  Clear override
                </button>
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
}
