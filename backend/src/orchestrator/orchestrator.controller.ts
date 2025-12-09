import {
  Controller,
  Post,
  Get,
  Body,
  Param,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import { OrchestratorService } from './orchestrator.service';

@Controller('orchestrator')
export class OrchestratorController {
  constructor(private readonly orchestratorService: OrchestratorService) {}

  @Post('run')
  @HttpCode(HttpStatus.OK)
  async run(
    @Body()
    body: {
      question: string;
      servo_motor_id?: string;
      run_id?: string;
    },
  ) {
    return this.orchestratorService.run(
      body.question,
      body.servo_motor_id,
      body.run_id,
    );
  }

  @Get('status/:runId')
  async getRunStatus(@Param('runId') runId: string) {
    return this.orchestratorService.getRunStatus(runId);
  }

  @Get('health')
  async healthCheck() {
    return this.orchestratorService.healthCheck();
  }
}
