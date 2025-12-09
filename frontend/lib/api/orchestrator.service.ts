import { apiClient } from './client';

export interface AgentRunResult {
  success: boolean;
  run_id: string;
  answer?: string;
  error?: string;
  events: Array<{
    timestamp: string;
    agent: string;
    type: string;
    data: any;
  }>;
  agent_states: Record<string, {
    status: string;
    output?: string;
    error?: string;
  }>;
  anomaly_detected?: boolean;
  speed_adjusted?: boolean;
}

export interface AgentRunStatus {
  id: string;
  clientRunId: string;
  question: string;
  status: 'RUNNING' | 'COMPLETED' | 'FAILED' | 'CANCELLED';
  currentAgent?: string;
  finalAnswer?: string;
  startedAt: string;
  completedAt?: string;
  errorMessage?: string;
}

export const orchestratorService = {
  async run(
    question: string,
    servoMotorId?: string,
    runId?: string
  ): Promise<{ success: boolean; data: AgentRunResult }> {
    const response = await apiClient.post<{ success: boolean; data: AgentRunResult }>(
      '/orchestrator/run',
      {
        question,
        servo_motor_id: servoMotorId,
        run_id: runId,
      }
    );
    return response.data;
  },

  async getRunStatus(runId: string): Promise<{ success: boolean; data: AgentRunStatus }> {
    const response = await apiClient.get<{ success: boolean; data: AgentRunStatus }>(
      `/orchestrator/status/${runId}`
    );
    return response.data;
  },

  async healthCheck(): Promise<{ success: boolean; status: string; data?: any; error?: string }> {
    const response = await apiClient.get<{ success: boolean; status: string; data?: any; error?: string }>(
      '/orchestrator/health'
    );
    return response.data;
  },
};
