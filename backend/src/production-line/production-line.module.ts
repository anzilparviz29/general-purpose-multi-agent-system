import { Module } from '@nestjs/common';
import { ProductionLineService } from './production-line.service';
import { ProductionLineController } from './production-line.controller';
import { PrismaModule } from '../prisma/prisma.module';

/**
 * NestJS Module for Production Line Management
 * Follows best practices for module organization and dependency injection
 */
@Module({
  imports: [PrismaModule],
  controllers: [ProductionLineController],
  providers: [ProductionLineService],
  exports: [ProductionLineService], // Export service for use in other modules
})
export class ProductionLineModule {}
