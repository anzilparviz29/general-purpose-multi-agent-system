import { Module, forwardRef } from '@nestjs/common';
import { HttpModule } from '@nestjs/axios';
import { ConfigModule } from '@nestjs/config';
import { ServiceNowService } from './servicenow.service';
import { ServiceNowController } from './servicenow.controller';
import { MaintenanceModule } from '../maintenance/maintenance.module';

@Module({
  imports: [
    HttpModule.register({
      timeout: 30000, // 30 seconds
      maxRedirects: 5,
    }),
    ConfigModule,
    forwardRef(() => MaintenanceModule), // Use forwardRef to handle circular dependency
  ],
  controllers: [ServiceNowController],
  providers: [ServiceNowService],
  exports: [ServiceNowService],
})
export class ServiceNowModule {}
