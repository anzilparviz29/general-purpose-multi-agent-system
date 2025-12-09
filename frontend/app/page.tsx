"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";

type AgentEvent = {
  type: string;
  timestamp: number;
  trace_id?: string;
  client_run_id?: string;
  seq?: number;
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

type ServiceNowEvent = {
  sysId: string;
  number: string;
  shortDescription: string;
  state: string;
  agentDecision: string;
  receivedAt: Date;
  autoRunClientId?: string;
};

type AutoRunToast = {
  incident?: string;
  description?: string;
  traceId?: string;
  timestamp: Date;
};

const API_BASE =
  process.env.NEXT_PUBLIC_API_BASE?.replace(/\/$/, "") || "/api/orchestrator";

export default function Home() {
  const [question, setQuestion] = useState("");
  const [dryRun, setDryRun] = useState(true);
  const [skipTests, setSkipTests] = useState(true);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [autoRunEnabled, setAutoRunEnabled] = useState(false);
  const [autoRunLoading, setAutoRunLoading] = useState(true);
  const [autoRunError, setAutoRunError] = useState<string | null>(null);
  const [events, setEvents] = useState<AgentEvent[]>([]);
  const [sharedState, setSharedState] = useState<Record<string, unknown> | null>(null);
  const [selectedAgent, setSelectedAgent] = useState<AgentCard | null>(null);
  const [serviceNowEvents, setServiceNowEvents] = useState<ServiceNowEvent[]>([]);
  const [autoRunToast, setAutoRunToast] = useState<AutoRunToast | null>(null);
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const lastAutoTraceRef = useRef<string | null>(null);
  const liveCursorRef = useRef(0);
  const livePollRef = useRef<number | null>(null);
  const liveActiveRef = useRef(false);
  const liveClientIdRef = useRef<string | null>(null);
  const liveFetchRef = useRef(false);
  const seenAutoRunClientsRef = useRef<Set<string>>(new Set());

  const decisionClass = (value: string) => {
    if (!value) return "default";
    const token = value.toString().trim().split(/[^\w]/)[0];
    return token ? token.toLowerCase() : "default";
  };

  const stateClass = (value: string) => {
    if (!value) return "default";
    const token = value.toString().trim().split(/[^\w]/)[0];
    return token ? token.toLowerCase() : "default";
  };

  const safeString = (value: unknown) =>
    typeof value === "string" && value.trim().length > 0 ? value : undefined;

  const makeRunId = () => {
    if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
      return crypto.randomUUID();
    }
    return `run-${Date.now()}-${Math.random().toString(16).slice(2)}`;
  };

  const mergeLiveOutputs = useCallback((batch: AgentEvent[]) => {
    if (!batch.length) return;
    setSharedState((prev) => {
      const base = prev ? { ...prev } : {};
      let changed = false;
      batch.forEach((event) => {
        if (event.type === "node_completed" && event.node && event.output) {
          base[`${event.node}_output`] = event.output;
          changed = true;
        }
      });
      return changed ? base : prev;
    });
  }, []);

  const stopLivePolling = useCallback(() => {
    liveActiveRef.current = false;
    liveClientIdRef.current = null;
    if (livePollRef.current !== null) {
      window.clearInterval(livePollRef.current);
      livePollRef.current = null;
    }
  }, []);

  const pollLiveEvents = useCallback(async () => {
    if (!liveActiveRef.current || liveFetchRef.current) {
      return;
    }
    liveFetchRef.current = true;
    try {
      const params = new URLSearchParams();
      params.set("since", String(liveCursorRef.current));
      if (liveClientIdRef.current) {
        params.set("client", liveClientIdRef.current);
      }
      const response = await fetch(`/api/orchestrator/events/live?${params.toString()}`, {
        cache: "no-store"
      });
      if (!response.ok) return;
      const payload = await response.json();
      if (typeof payload.cursor === "number") {
        liveCursorRef.current = payload.cursor;
      }
      if (Array.isArray(payload.events) && payload.events.length > 0) {
        setEvents((prev) => {
          const next = [...prev];
          const seenSeq = new Set<number>();
          next.forEach((event) => {
            const seqValue = (event as { seq?: number }).seq;
            if (typeof seqValue === "number") {
              seenSeq.add(seqValue);
            }
          });
          payload.events.forEach((event: AgentEvent & { seq?: number }) => {
            const seq = typeof event.seq === "number" ? event.seq : undefined;
            if (seq && seenSeq.has(seq)) {
              return;
            }
            next.push(event);
            if (seq) {
              seenSeq.add(seq);
            }
            if (event.type === "trace_completed") {
              stopLivePolling();
            }
          });
          mergeLiveOutputs(payload.events);
          return next;
        });
      }
    } catch {
      // ignore polling errors
    } finally {
      liveFetchRef.current = false;
    }
  }, [stopLivePolling, mergeLiveOutputs]);

  const startLivePolling = useCallback(
    (clientId: string) => {
      stopLivePolling();
      liveCursorRef.current = 0;
      liveClientIdRef.current = clientId;
      liveActiveRef.current = true;
      pollLiveEvents();
      livePollRef.current = window.setInterval(pollLiveEvents, 1000);
    },
    [pollLiveEvents, stopLivePolling]
  );

  useEffect(() => () => stopLivePolling(), [stopLivePolling]);

  useEffect(() => {
    let cancelled = false;
    let controller: AbortController | null = null;

    async function fetchEvents() {
      try {
        controller = new AbortController();
        const response = await fetch(`${API_BASE}/hooks/servicenow`, {
          signal: controller.signal,
          headers: { Accept: "application/json" },
        });
        if (!response.ok) {
          return;
        }
        const ct = response.headers.get("content-type") || "";
        if (!ct.includes("application/json")) {
          return;
        }
        const payload = (await response.json()) as {
          events?: Array<Record<string, unknown>>;
        };
        if (!payload?.events || !Array.isArray(payload.events)) {
          return;
        }
        const parsed = payload.events
          .map((entry) => {
            if (!entry || typeof entry !== "object") return null;
            const autoRunClientId =
              typeof (entry as { auto_run_client_id?: unknown }).auto_run_client_id === "string"
                ? ((entry as { auto_run_client_id: string }).auto_run_client_id || "").trim() || undefined
                : undefined;
            const record =
              (entry.record as Record<string, unknown> | undefined) ||
              (entry.payload as Record<string, unknown> | undefined) ||
              ((entry as { payload?: { result?: Record<string, unknown> } }).payload?.result ??
                null);
            if (!record || typeof record !== "object") return null;
            const sysId = (record.sys_id as string) ?? "unknown";
            const number = (record.number as string) ?? "—";
            const shortDescription =
              (record.short_description as string) ??
              (record.description as string) ??
              "";
            const state = (record.state as string) ?? "";
            const agentDecision =
              (record.u_agent_execution_decision as string) ??
              (record.agent_execution_decision as string) ??
              "";
            const ts =
              (entry.received_at as number | undefined) ??
              (record.inserted_at as string | number | undefined);
            const receivedAt =
              typeof ts === "number"
                ? new Date(ts * 1000)
                : ts
                ? new Date(ts)
                : new Date();
            const event: ServiceNowEvent = {
              sysId,
              number,
              shortDescription,
              state,
              agentDecision,
              receivedAt,
            };
            if (autoRunClientId) {
              event.autoRunClientId = autoRunClientId;
            };
            return event;
          })
          .filter((item): item is ServiceNowEvent => item !== null);

        if (!cancelled) {
          setServiceNowEvents(parsed);
          parsed.forEach((event) => {
            if (!event.autoRunClientId) {
              return;
            }
            if (seenAutoRunClientsRef.current.has(event.autoRunClientId)) {
              return;
            }
            seenAutoRunClientsRef.current.add(event.autoRunClientId);
            setEvents([]);
            setSharedState({});
            startLivePolling(event.autoRunClientId);
          });
        }
      } catch (err) {
        if (err instanceof DOMException && err.name === "AbortError") {
          return;
        }
        console.error("Failed to fetch ServiceNow events", err);
      }
    }

    fetchEvents();
    const interval = window.setInterval(fetchEvents, 5000);
    return () => {
      cancelled = true;
      if (controller) {
        controller.abort();
      }
      window.clearInterval(interval);
    };
  }, [startLivePolling]);

  useEffect(() => {
    let cancelled = false;
    async function loadAutoRun() {
      try {
        setAutoRunLoading(true);
        setAutoRunError(null);
        const response = await fetch("/api/orchestrator/auto-run", { cache: "no-store" });
        if (!response.ok) {
          throw new Error("Request failed");
        }
        const payload = await response.json();
        if (!cancelled) {
          setAutoRunEnabled(Boolean(payload.enabled));
        }
      } catch (err) {
        if (!cancelled) {
          setAutoRunError("Unable to load auto-run preference");
        }
      } finally {
        if (!cancelled) {
          setAutoRunLoading(false);
        }
      }
    }
    loadAutoRun();
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(
    () => () => {
      if (toastTimerRef.current) {
        clearTimeout(toastTimerRef.current);
        toastTimerRef.current = null;
      }
    },
    []
  );

  function showToast(payload: AutoRunToast) {
    setAutoRunToast(payload);
    if (toastTimerRef.current) {
      clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = setTimeout(() => {
      setAutoRunToast(null);
      toastTimerRef.current = null;
    }, 7000);
  }

  const dismissToast = () => {
    if (toastTimerRef.current) {
      clearTimeout(toastTimerRef.current);
      toastTimerRef.current = null;
    }
    setAutoRunToast(null);
  };

  useEffect(() => {
    let cancelled = false;
    async function pollAutoRuns() {
      try {
        const response = await fetch("/api/orchestrator/recent", { cache: "no-store" });
        if (!response.ok) return;
        const payload = await response.json();
        if (cancelled || !payload?.runs || !Array.isArray(payload.runs)) return;
        const autoRuns = payload.runs.filter((run: any) => {
          const trigger = run.trigger || run.auto_trigger || run.autoTrigger;
          return typeof trigger === "string" && trigger.startsWith("servicenow_");
        });
        if (!autoRuns.length) return;
        const latest = autoRuns[autoRuns.length - 1];
        const traceId: string | undefined = latest.trace_id || latest.traceId || undefined;
        const runKey = traceId || String(latest.ts || Date.now());
        if (lastAutoTraceRef.current === runKey) {
          return;
        }
        lastAutoTraceRef.current = runKey;
        if (liveActiveRef.current) {
          return;
        }
        const context =
          (latest.context as Record<string, unknown> | undefined) ||
          (latest.auto_context as Record<string, unknown> | undefined) ||
          null;
        const shared =
          (latest.shared_state as Record<string, unknown> | undefined) ||
          (latest.sharedState as Record<string, unknown> | undefined) ||
          null;
        const latestEvents = Array.isArray(latest.events) ? (latest.events as AgentEvent[]) : [];
        if (shared) {
          setSharedState(shared);
        }
        setEvents(latestEvents);
        const contextAny = context as Record<string, any> | null;
        const transformerCtx = contextAny?.transformer as Record<string, unknown> | undefined;
        const postgresCtx =
          (contextAny?.postgres as Record<string, unknown> | undefined) ||
          (contextAny?.postgres_task as Record<string, unknown> | undefined);
        const mysqlCtx = contextAny?.mysql as Record<string, unknown> | undefined;
        const incidentId =
          safeString(contextAny?.["incident_number"]) ||
          safeString(transformerCtx?.["incident_number"]) ||
          safeString(postgresCtx?.["incident_number"]) ||
          safeString(mysqlCtx?.["incident_number"]);
        const description =
          safeString(contextAny?.["short_description"]) ||
          safeString(transformerCtx?.["short_description"]) ||
          safeString(postgresCtx?.["short_description"]) ||
          safeString(mysqlCtx?.["short_description"]);
        showToast({
          incident: incidentId,
          description,
          traceId,
          timestamp: latest.ts ? new Date(latest.ts * 1000) : new Date(),
        });
      } catch {
        // ignore polling errors
      }
    }
    pollAutoRuns();
    const interval = window.setInterval(pollAutoRuns, 5000);
    return () => {
      cancelled = true;
      window.clearInterval(interval);
    };
  }, []);

  const webhookEvents = useMemo(() => {
    if (serviceNowEvents.length > 0) {
      return serviceNowEvents;
    }
    const raw = (sharedState?._webhook_events ?? []) as unknown;
    if (!Array.isArray(raw)) return [];
    return raw
      .map((entry) => {
        if (!entry || typeof entry !== "object") return null;
        const e = entry as {
          received_at?: number;
          source?: string;
          payload?: Record<string, unknown>;
          record?: Record<string, unknown>;
        };
        const result =
          (e.record as Record<string, unknown> | undefined) ||
          (e.payload as { result?: Record<string, unknown> })?.result ||
          e.payload;
        if (!result || typeof result !== "object") return null;
        const sysId = (result.sys_id as string) ?? "unknown";
        const number = (result.number as string) ?? "—";
        const shortDescription =
          (result.short_description as string) ?? (result.description as string) ?? "";
        const state = (result.state as string) ?? "";
        const agentDecision =
          (result.u_agent_execution_decision as string) ??
          (result.agent_execution_decision as string) ??
          "";
        const receivedAt = e.received_at
          ? new Date(e.received_at * 1000)
          : new Date();
        return {
          sysId,
          number,
          shortDescription,
          state,
          agentDecision,
          receivedAt,
        };
      })
      .filter((item): item is ServiceNowEvent => item !== null);
  }, [serviceNowEvents, sharedState]);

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

  const runningNodes = useMemo(() => {
    const lastStart: Record<string, number> = {};
    const lastComplete: Record<string, number> = {};
    events.forEach((event) => {
      if (!event?.node || typeof event.timestamp !== "number") return;
      if (event.type === "node_started") {
        lastStart[event.node] = event.timestamp;
      } else if (event.type === "node_completed") {
        lastComplete[event.node] = event.timestamp;
      }
    });
    const running = new Set<string>();
    Object.keys(lastStart).forEach((node) => {
      const startTs = lastStart[node];
      const endTs = lastComplete[node] ?? -Infinity;
      if (startTs && startTs >= endTs) {
        running.add(node);
      }
    });
    return running;
  }, [events]);

  const formatActivityTime = useCallback((node: string) => {
    const event = latestEvents[node];
    if (!event?.timestamp) return "—";
    const date = new Date(event.timestamp * 1000);
    return date.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", second: "2-digit" });
  }, [latestEvents]);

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
    const supervisorOutput =
      (sharedState?.Supervisor_output as
      | { steps?: Array<Record<string, unknown>>; needs_research?: boolean; notes?: string }
      | undefined) ||
      (latestEvents["Supervisor"]?.output as
        | { steps?: Array<Record<string, unknown>>; needs_research?: boolean; notes?: string }
        | undefined);
    const researcherOutput =
      (sharedState?.Researcher_output as
      | { findings?: Array<Record<string, unknown>>; citations?: Array<Record<string, unknown>> }
      | undefined) ||
      (latestEvents["Researcher"]?.output as
        | { findings?: Array<Record<string, unknown>>; citations?: Array<Record<string, unknown>> }
        | undefined);
    const synthesizerOutput =
      (sharedState?.Synthesizer_output as
      | { draft?: string; sections?: Array<Record<string, unknown>> }
      | undefined) ||
      (latestEvents["Synthesizer"]?.output as
        | { draft?: string; sections?: Array<Record<string, unknown>> }
        | undefined);
    const executorOutputRaw =
      (sharedState?.Executor_output as
      | { response?: string; actions?: Array<Record<string, unknown>>; artifacts?: Array<Record<string, unknown>>; sources?: Array<unknown> }
      | undefined) ||
      (latestEvents["Executor"]?.output as
        | {
            response?: string;
            actions?: Array<Record<string, unknown>>;
            artifacts?: Array<Record<string, unknown>>;
            sources?: Array<unknown>;
          }
        | undefined);
    const reviewerOutput =
      (sharedState?.Reviewer_output as
      | { approved?: boolean; issues?: Array<Record<string, unknown>>; final?: string }
      | undefined) ||
      (latestEvents["Reviewer"]?.output as
        | { approved?: boolean; issues?: Array<Record<string, unknown>>; final?: string }
        | undefined);

    const supervisorSteps = Array.isArray(supervisorOutput?.steps) ? supervisorOutput.steps.length : 0;
    const researcherFindings = Array.isArray(researcherOutput?.findings) ? researcherOutput.findings.length : 0;
    const researcherCitations = Array.isArray(researcherOutput?.citations) ? researcherOutput.citations.length : 0;
    const synthesizerSections = Array.isArray(synthesizerOutput?.sections) ? synthesizerOutput.sections.length : 0;
    const synthesizerDraftReady =
      typeof synthesizerOutput?.draft === "string" && synthesizerOutput.draft.trim().length > 0;
    const executorActions = Array.isArray(executorOutputRaw?.actions) ? executorOutputRaw.actions.length : 0;
    const executorArtifacts = Array.isArray(executorOutputRaw?.artifacts) ? executorOutputRaw.artifacts.length : 0;
    const executorResponseReady =
      typeof executorOutputRaw?.response === "string" && executorOutputRaw.response.trim().length > 0;
    const reviewerIssues = Array.isArray(reviewerOutput?.issues) ? reviewerOutput.issues.length : 0;

    const snippet = (text?: unknown, max = 180) => {
      if (text === undefined || text === null) return "";
      const raw =
        typeof text === "string"
          ? text
          : (() => {
              try {
                return JSON.stringify(text);
              } catch {
                return String(text);
              }
            })();
      const compact = raw.replace(/\s+/g, " ").trim();
      return compact.length > max ? `${compact.slice(0, max)}…` : compact;
    };

    const supervisorDetails = (() => {
      const details: string[] = [];
      if (supervisorOutput?.notes) {
        details.push(snippet(supervisorOutput.notes, 240));
      }
      if (Array.isArray(supervisorOutput?.steps)) {
        supervisorOutput.steps.forEach((step, index) => {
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
        details.push("Supervisor workflow steps not captured yet.");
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

    const supervisorSummary = supervisorSteps > 0
      ? "Plan ready — open output to review steps."
      : "Awaiting guidance from Supervisor.";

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
        id: "Supervisor",
        name: "Supervisor Agent",
        role: "Supervisor",
        icon: "🗺️",
        status: supervisorSteps > 0 || supervisorOutput?.notes ? "active" : "idle",
        currentTask:
          supervisorSteps > 0
            ? `Structured ${supervisorSteps} orchestration ${
                supervisorSteps === 1 ? "step" : "steps"
              }`
            : "Awaiting mission briefing",
        primaryMetric: {
          label: "Plan Coverage",
          value: supervisorSteps > 0 ? "100%" : "0%",
          percent: supervisorSteps > 0 ? 100 : 0
        },
        stats: [
          { label: "Steps", value: supervisorSteps },
          { label: "Needs Research", value: supervisorOutput?.needs_research ? "Yes" : "No" }
        ],
        lastActivity: formatActivityTime("Supervisor"),
        footer: supervisorOutput?.notes
          ? "Supervisor notes captured — open output to read details."
          : "No supervisor notes captured yet.",
        details: supervisorDetails,
        links: [
          supervisorOutput?.needs_research ? "Supervisor ➜ Researcher" : "Supervisor ➜ Synthesizer"
        ],
        summary: supervisorSummary,
        output: supervisorOutput ? (supervisorOutput as Record<string, unknown>) : null
      },
      {
        id: "Researcher",
        name: "Researcher Agent",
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
        name: "Synthesizer Agent",
        role: "Synthesizer",
        icon: "🧠",
        status: synthesizerSections > 0 || synthesizerOutput?.draft ? "active" : "idle",
        currentTask:
          synthesizerSections > 0
            ? `Assembled ${synthesizerSections} narrative ${synthesizerSections === 1 ? "section" : "sections"}`
            : synthesizerDraftReady
            ? "Draft compiled from research package"
            : "Awaiting supervisor & researcher output",
        primaryMetric: {
          label: "Draft Quality",
          value: synthesizerSections > 0 || synthesizerDraftReady ? "100%" : "0%",
          percent: synthesizerSections > 0 || synthesizerDraftReady ? 100 : 0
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
        status: executorActions > 0 || executorArtifacts > 0 || executorResponseReady ? "active" : "idle",
        currentTask:
          executorActions > 0
            ? `Prepared ${executorActions} actionable follow-up ${executorActions === 1 ? "item" : "items"}`
            : executorResponseReady
            ? "Published final response"
            : "Awaiting synthesized solution",
        primaryMetric: {
          label: "Delivery Ready",
          value: executorActions > 0 || executorResponseReady ? "100%" : "0%",
          percent: executorActions > 0 || executorResponseReady ? 100 : 0
        },
        stats: [
          { label: "Actions", value: executorActions },
          { label: "Artifacts", value: executorArtifacts }
        ],
        lastActivity: formatActivityTime("Executor"),
        footer: executorResponseReady ? "Executor response published." : "No final response generated yet.",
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
  }, [sharedState, latestEvents, formatActivityTime]);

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
    const clientRunId = makeRunId();
    setLoading(true);
    setError(null);
    setEvents([]);
    setSharedState({});
    startLivePolling(clientRunId);
    try {
      const response = await fetch(`${API_BASE}/run`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          question: question.trim() || null,
          dry_run: dryRun,
          skip_tests: skipTests,
          client_run_id: clientRunId
        })
      });
      const ct = response.headers.get("content-type") || "";
      if (!ct.includes("application/json")) {
        const text = await response.text();
        throw new Error(`HTTP ${response.status} ${response.statusText}: ${text.slice(0, 180)}`);
      }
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
      stopLivePolling();
      setLoading(false);
    }
  }

  async function toggleAutoRun(next: boolean) {
    setAutoRunLoading(true);
    setAutoRunError(null);
    try {
      const response = await fetch("/api/orchestrator/auto-run", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ enabled: next })
      });
      if (!response.ok) {
        throw new Error("Request failed");
      }
      const payload = await response.json();
      setAutoRunEnabled(Boolean(payload.enabled));
    } catch (err) {
      setAutoRunError("Failed to update auto-run setting");
    } finally {
      setAutoRunLoading(false);
    }
  }

  return (
    <div className="app-shell">
      <header className="top-nav">
        <div className="brand">
         
          <div>
          
            <span>Kyndryl AI Accelerator (VESA)</span>
          </div>
        </div>
        <nav className="nav-links">
          <Link href="/" className="nav-link active">
            Multi-Agent
          </Link>
          <Link href="/injector" className="nav-link">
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
          <span className="status-pill ok">All Systems Operational</span>
          <div className="nav-meta">
            
          </div>
        </div>
      </header>

      {autoRunToast && (
        <div className="auto-toast">
          <div>
            <p className="auto-toast-eyebrow">FPL Incident Detected</p>
            <p className="auto-toast-title">
              Auto-run started
              {autoRunToast.incident ? ` for ${autoRunToast.incident}` : ""}.
            </p>
            {autoRunToast.description && (
              <p className="auto-toast-body">{autoRunToast.description}</p>
            )}
            <p className="auto-toast-meta">
              {autoRunToast.timestamp.toLocaleTimeString()} ·{" "}
              {autoRunToast.traceId ? `Trace ${autoRunToast.traceId.slice(0, 8)}…` : "Awaiting trace"}
            </p>
          </div>
          <button type="button" className="auto-toast-dismiss" onClick={dismissToast}>
            ×
          </button>
        </div>
      )}

      <main className="app">
        <section className="hero">
          <div className="hero-heading">
            <div>
              <h1>Multi-Agent System Console</h1>
              <p>
                Coordinate Supervisor, Researcher, Synthesizer, Executor, and Reviewer agents with a clear mission summary,
                real-time timeline, and full shared state visibility.
              </p>
            </div>
            <div className="hero-actions">
              <button type="button" className="secondary">Refresh Data</button>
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
            
              </p>
            </div>
            <span className="section-chip">{sharedState ? "Run complete" : "Awaiting run"}</span>
          </div>
          <div className={`agent-grid${runningNodes.size ? " has-running" : ""}`}>
            {agentCards.map((card) => {
              const isRunning = runningNodes.has(card.id);
              return (
                <article
                  key={card.id}
                  className={`agent-card ${card.status}${isRunning ? " is-running" : ""}`}
                >
                  <div className="agent-card-header">
                    <div className="agent-card-title">
                      <span className="agent-icon">{card.icon}</span>
                      <div>
                        <h3>{card.name}</h3>
                        <span>{card.role}</span>
                      </div>
                    </div>
                    <span
                    className={`agent-status-badge ${isRunning ? "active" : card.status}`}
                    >
                    {isRunning && (
                      <span className="agent-status-spinner" aria-hidden="true" />
                    )}
                    {isRunning ? "RUNNING" : card.status.toUpperCase()}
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
              );
            })}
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

        {webhookEvents.length > 0 && (
          <section className="card servicenow-card">
            <div className="card-header">
              <h2>Recent ServiceNow Inserts</h2>
              <p className="section-subtitle">
                Captured automatically from the ServiceNow webhook.
              </p>
            </div>
            <div className="table-wrapper">
              <table className="data-table sn-table">
                <thead>
                  <tr>
                    <th>Number</th>
                    <th>Description</th>
                    <th>Agent Execution Decision</th>
                    <th>State</th>
                    <th className="sn-table__time">Received</th>
                  </tr>
                </thead>
                <tbody>
                  {webhookEvents.slice().reverse().map((entry) => (
                    <tr key={entry.sysId + entry.receivedAt.toISOString()}>
                      <td className="sn-table__number">{entry.number}</td>
                      <td title={entry.shortDescription || "—"}>
                        {entry.shortDescription || "—"}
                      </td>
                      <td>
                        <span className={`sn-pill sn-pill--state-${decisionClass(entry.agentDecision)}`}>
                          {entry.agentDecision || "—"}
                        </span>
                      </td>
                      <td>
                        <span className={`sn-pill sn-pill--state-${stateClass(entry.state)}`}>
                          {entry.state || "—"}
                        </span>
                      </td>
                      <td className="sn-table__time">
                        {entry.receivedAt.toLocaleString([], {
                          hour: "2-digit",
                          minute: "2-digit",
                          second: "2-digit",
                          year: "numeric",
                          month: "short",
                          day: "2-digit",
                        })}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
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
            <label className="switch">
              <input
                type="checkbox"
                checked={autoRunEnabled}
                onChange={(event) => toggleAutoRun(event.target.checked)}
                disabled={autoRunLoading}
              />
              <span>Auto-run on FPL ServiceNow incidents</span>
            </label>
            <button type="button" onClick={runOrchestrator} disabled={loading}>
              {loading ? "Running…" : "Run orchestrator"}
            </button>
          </div>
          <div className="status">
            {loading && <span>Working…</span>}
            {error && <span className="error">Error: {error}</span>}
            {autoRunError && <span className="error">{autoRunError}</span>}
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
