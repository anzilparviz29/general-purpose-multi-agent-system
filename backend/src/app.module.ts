import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { ScheduleModule } from '@nestjs/schedule';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { PrismaModule } from './prisma/prisma.module';
import { RoboticArmModule } from './robotic-arm/robotic-arm.module';
import { ServoMotorModule } from './servo-motor/servo-motor.module';
import { TelemetryModule } from './telemetry/telemetry.module';
import { ProductionLineModule } from './production-line/production-line.module';
import { CarbonFootprintModule } from './carbon-footprint/carbon-footprint.module';
import { MaintenanceModule } from './maintenance/maintenance.module';
import { KnowledgeBaseModule } from './knowledge-base/knowledge-base.module';
import { OrchestratorModule } from './orchestrator/orchestrator.module';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: '.env',
    }),
    ScheduleModule.forRoot(),
    PrismaModule, 
    RoboticArmModule, 
    ServoMotorModule, 
    TelemetryModule,
    ProductionLineModule,
    CarbonFootprintModule,
    MaintenanceModule,
    KnowledgeBaseModule,
    OrchestratorModule,
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
