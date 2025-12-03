import { Module } from '@nestjs/common';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { PrismaModule } from './prisma/prisma.module';
import { RoboticArmModule } from './robotic-arm/robotic-arm.module';
import { ServoMotorModule } from './servo-motor/servo-motor.module';
import { TelemetryModule } from './telemetry/telemetry.module';

@Module({
  imports: [PrismaModule, RoboticArmModule, ServoMotorModule, TelemetryModule],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
