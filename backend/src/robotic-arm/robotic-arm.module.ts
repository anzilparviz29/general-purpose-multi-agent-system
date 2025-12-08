import { Module } from '@nestjs/common';
import { RoboticArmService } from './robotic-arm.service';
import { RoboticArmController } from './robotic-arm.controller';
import { PrismaModule } from '../prisma/prisma.module';

/**
 * Module encapsulating Robotic Arm feature
 * Follows modular architecture pattern for separation of concerns
 */
@Module({
  imports: [PrismaModule],
  controllers: [RoboticArmController],
  providers: [RoboticArmService],
  exports: [RoboticArmService], // Export service for use in other modules if needed
})
export class RoboticArmModule {}
