export const OBSERVABILITY_ENV_KEYS = [
  "SERVICENOW_INSTANCE_URL",
  "SERVICENOW_USERNAME",
  "SERVICENOW_PASSWORD",
  "SERVICENOW_OAUTH_TOKEN",
  "SERVICENOW_DEFAULT_SHORT_DESCRIPTION",
  "SERVICENOW_DEFAULT_DESCRIPTION",
  "SERVICENOW_DEFAULT_IMPACT",
  "SERVICENOW_DEFAULT_URGENCY",
  "SERVICENOW_DEFAULT_PRIORITY",
  "AZURE_OPENAI_ENDPOINT",
  "AZURE_OPENAI_DEPLOYMENT_NAME",
  "AZURE_OPENAI_API_KEY",
  "AZURE_OPENAI_API_VERSION",
  "OLLAMA_HOST",
  "QWEN_MODEL",
  "DRY_RUN",
  // Langfuse telemetry (optional)
  "LANGFUSE_PUBLIC_KEY",
  "LANGFUSE_SECRET_KEY",
  "LANGFUSE_BASE_URL",
  // Some Langfuse deployments require the explicit project ID for deep links
  "LANGFUSE_PROJECT_ID",
  // Optional custom console link template
  "LANGFUSE_TRACE_URL_TEMPLATE"
] as const;

export type ObservabilityEnvKey = (typeof OBSERVABILITY_ENV_KEYS)[number];

export type AgentSummary = {
  name: string;
  role: string;
  focus: string;
  status: "healthy" | "degraded" | "offline";
};

export const REGISTERED_AGENTS: AgentSummary[] = [
  {
    name: "Supervisor",
    role: "Defines tasks",
    focus: "Breaks the user request into actionable steps",
    status: "healthy"
  },
  {
    name: "Researcher",
    role: "Finds supporting data",
    focus: "Queries ServiceNow & knowledge bases",
    status: "healthy"
  },
  {
    name: "Synthesizer",
    role: "Summarizes findings",
    focus: "Assembles the narrative for the Executor",
    status: "healthy"
  },
  {
    name: "Executor",
    role: "Takes action",
    focus: "Runs MCP tools & ServiceNow updates",
    status: "healthy"
  },
  {
    name: "Reviewer",
    role: "QA / Guardrails",
    focus: "Validates outcomes & policy compliance",
    status: "healthy"
  }
];

export const MCP_REGISTRATIONS = [
  {
    name: "ServiceNow",
    tools: ["servicenow.create_record", "servicenow.update_record", "servicenow.query_table"],
    scope: "Incident table + custom defaults"
  },
  {
    name: "Elasticsearch",
    tools: ["elasticsearch.indices_create"],
    scope: "Observability & search indices"
  },
  {
    name: "OpenWeather",
    tools: ["openweather.forecast"],
    scope: "Auxiliary context for weather-aware tasks"
  }
];

export const PERFORMANCE_METRICS = {
  speedMs: 4100,
  successRate: 0.92,
  userSentiment: {
    thumbsUp: 18,
    thumbsDown: 2
  }
};

export const EVALUATION_SUMMARY = [
  {
    title: "ServiceNow Task Evaluations",
    entries: [
      { metric: "Tickets resolved", value: "12 / 15" },
      { metric: "SLA breaches", value: "0" }
    ]
  },
  {
    title: "Retrieval-Augmented Generation",
    entries: [
      { metric: "Accuracy", value: "94%" },
      { metric: "Recall", value: "90%" }
    ]
  },
  {
    title: "Policy Compliance",
    entries: [
      { metric: "Data privacy violations", value: "0" },
      { metric: "Guardrail interventions", value: "1 (auto-resolved)" }
    ]
  }
];
