import { Module, forwardRef } from '@nestjs/common';
import { TelemetryService } from './telemetry.service';
import { TelemetryController } from './telemetry.controller';
import { TelemetryGeneratorService } from './telemetry-generator.service';
import { PrismaModule } from '../prisma/prisma.module';
import { CarbonFootprintModule } from '../carbon-footprint/carbon-footprint.module';

/**
 * Module for telemetry data management
 * Handles sensor readings from servo motors and generates mock data
 */
@Module({
  imports: [PrismaModule, forwardRef(() => CarbonFootprintModule)],
  controllers: [TelemetryController],
  providers: [TelemetryService, TelemetryGeneratorService],
  exports: [TelemetryService],
})
export class TelemetryModule {}
