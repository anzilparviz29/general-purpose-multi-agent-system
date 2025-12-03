import { Module } from '@nestjs/common';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { PrismaModule } from './prisma/prisma.module';
import { RoboticArmModule } from './robotic-arm/robotic-arm.module';

@Module({
  imports: [PrismaModule, RoboticArmModule],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
