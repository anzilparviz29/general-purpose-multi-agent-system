import { Injectable, Logger, HttpException, HttpStatus } from '@nestjs/common';
import { HttpService } from '@nestjs/axios';
import { ConfigService } from '@nestjs/config';
import { firstValueFrom } from 'rxjs';

@Injectable()
export class OrchestratorService {
  private readonly logger = new Logger(OrchestratorService.name);
  private readonly orchestratorUrl: string;

  constructor(
    private readonly httpService: HttpService,
    private readonly configService: ConfigService,
  ) {
    const host = this.configService.get<string>('ORCHESTRATOR_HOST', 'localhost');
    const port = this.configService.get<string>('ORCHESTRATOR_PORT', '8009');
    this.orchestratorUrl = `http://${host}:${port}`;
  }

  /**
   * Run the orchestrator with a question and optional servo motor ID
   */
  async run(question: string, servoMotorId?: string, runId?: string) {
    try {
      this.logger.log(`Running orchestrator: ${question.substring(0, 50)}...`);

      const payload = {
        question,
        servo_motor_id: servoMotorId,
        run_id: runId || `run_${Date.now()}`,
      };

      const response = await firstValueFrom(
        this.httpService.post(`${this.orchestratorUrl}/run`, payload, {
          timeout: 60000, // 60 second timeout
        }),
      );

      return {
        success: true,
        data: response.data,
      };
    } catch (error) {
      this.logger.error(`Orchestrator run failed: ${error.message}`);

      if (error.response) {
        throw new HttpException(
          error.response.data || 'Orchestrator request failed',
          error.response.status || HttpStatus.INTERNAL_SERVER_ERROR,
        );
      }

      throw new HttpException(
        'Failed to connect to orchestrator service',
        HttpStatus.SERVICE_UNAVAILABLE,
      );
    }
  }

  /**
   * Get status of a specific run
   */
  async getRunStatus(runId: string) {
    try {
      const response = await firstValueFrom(
        this.httpService.get(`${this.orchestratorUrl}/status/${runId}`),
      );

      return {
        success: true,
        data: response.data,
      };
    } catch (error) {
      this.logger.error(`Failed to get run status: ${error.message}`);
      throw new HttpException(
        'Failed to fetch run status',
        HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }
  }

  /**
   * Check orchestrator health
   */
  async healthCheck() {
    try {
      const response = await firstValueFrom(
        this.httpService.get(`${this.orchestratorUrl}/health`, {
          timeout: 5000,
        }),
      );

      return {
        success: true,
        status: 'connected',
        data: response.data,
      };
    } catch (error) {
      this.logger.warn(`Orchestrator health check failed: ${error.message}`);
      return {
        success: false,
        status: 'disconnected',
        error: error.message,
      };
    }
  }
}
