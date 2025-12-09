import { 
  Controller, 
  Post, 
  Body, 
  Logger, 
  HttpCode, 
  HttpStatus,
  Headers,
} from '@nestjs/common';
import { ServiceNowService } from './servicenow.service';
import { MaintenanceService } from '../maintenance/maintenance.service';

export interface ServiceNowWebhookPayload {
  sys_id: string;
  number: string;
  state: string;
  short_description?: string;
  description?: string;
  work_notes?: string;
  close_notes?: string;
  u_maintenance_activity_id?: string;
  priority?: string;
  assignment_group?: string;
  assigned_to?: string;
  sys_updated_on?: string;
  sys_updated_by?: string;
}

@Controller('servicenow')
export class ServiceNowController {
  private readonly logger = new Logger(ServiceNowController.name);

  constructor(
    private readonly serviceNowService: ServiceNowService,
    private readonly maintenanceService: MaintenanceService,
  ) {}

  /**
   * Webhook endpoint to receive updates from ServiceNow
   * Configure this URL in ServiceNow Business Rules: https://your-domain/servicenow/webhook
   */
  @Post('webhook')
  @HttpCode(HttpStatus.OK)
  async handleWebhook(
    @Body() payload: ServiceNowWebhookPayload,
    @Headers('x-servicenow-signature') signature?: string,
  ) {
    this.logger.log(`Received ServiceNow webhook for incident ${payload.number}`);
    this.logger.debug(`Webhook payload: ${JSON.stringify(payload)}`);

    try {
      // Optional: Verify webhook signature if configured
      if (signature) {
        const isValid = await this.serviceNowService.verifyWebhookSignature(
          payload,
          signature,
        );
        if (!isValid) {
          this.logger.warn(`Invalid webhook signature for incident ${payload.number}`);
          return { 
            success: false, 
            message: 'Invalid signature' 
          };
        }
      }

      // Process the webhook and sync to maintenance record
      await this.serviceNowService.processWebhook(payload);

      this.logger.log(`Successfully processed webhook for incident ${payload.number}`);
      return { 
        success: true, 
        message: 'Webhook processed successfully' 
      };
    } catch (error) {
      this.logger.error(
        `Error processing webhook for incident ${payload.number}: ${error.message}`,
        error.stack,
      );
      // Return success to avoid ServiceNow retrying
      return { 
        success: false, 
        message: error.message 
      };
    }
  }

  /**
   * Manual sync endpoint to pull updates from ServiceNow for a specific maintenance record
   * POST /servicenow/sync/:maintenanceId
   */
  @Post('sync/:maintenanceId')
  async syncFromServiceNow(@Body('maintenanceId') maintenanceId: string) {
    this.logger.log(`Manual sync requested for maintenance ${maintenanceId}`);
    
    try {
      await this.serviceNowService.syncIncidentToMaintenance(maintenanceId);
      return { 
        success: true, 
        message: 'Sync completed successfully' 
      };
    } catch (error) {
      this.logger.error(
        `Error syncing maintenance ${maintenanceId}: ${error.message}`,
        error.stack,
      );
      throw error;
    }
  }

  /**
   * Create incident manually (not linked to maintenance)
   * POST /servicenow/create-manual
   */
  @Post('create-manual')
  @HttpCode(HttpStatus.CREATED)
  async createManualIncident(@Body() data: {
    short_description: string;
    description: string;
    priority?: string;
    urgency?: string;
    impact?: string;
    category?: string;
    subcategory?: string;
    assignment_group?: string;
    caller_id?: string;
  }) {
    this.logger.log(`Creating manual incident: ${data.short_description}`);
    
    try {
      const incident = await this.serviceNowService.createIncidentManual(data);
      
      return {
        success: true,
        data: incident,
        message: 'Incident created successfully',
      };
    } catch (error) {
      this.logger.error(
        `Error creating manual incident: ${error.message}`,
        error.stack,
      );
      throw error;
    }
  }
}
