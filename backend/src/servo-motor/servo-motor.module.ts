import { Module } from '@nestjs/common';
import { ServoMotorService } from './servo-motor.service';
import { ServoMotorController } from './servo-motor.controller';
import { PrismaModule } from '../prisma/prisma.module';

/**
 * Module for servo motor management
 * Handles CRUD operations for servo motors
 */
@Module({
  imports: [PrismaModule],
  controllers: [ServoMotorController],
  providers: [ServoMotorService],
  exports: [ServoMotorService],
})
export class ServoMotorModule {}
