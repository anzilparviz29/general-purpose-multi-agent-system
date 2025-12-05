import { Module } from '@nestjs/common';
import { TelemetryService } from './telemetry.service';
import { TelemetryController } from './telemetry.controller';
import { TelemetryGeneratorService } from './telemetry-generator.service';
import { PrismaModule } from '../prisma/prisma.module';

/**
 * Module for telemetry data management
 * Handles sensor readings from servo motors and generates mock data
 */
@Module({
  imports: [PrismaModule],
  controllers: [TelemetryController],
  providers: [TelemetryService, TelemetryGeneratorService],
  exports: [TelemetryService],
})
export class TelemetryModule {}
