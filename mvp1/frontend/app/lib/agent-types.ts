export type AgentEvent = {
  type: string;
  timestamp: number;
  node?: string;
  outcome?: string;
  output?: Record<string, unknown>;
  step?: number;
};

export type RunResponse = {
  success: boolean;
  events?: AgentEvent[];
  shared_state?: Record<string, unknown>;
  error?: string;
};
