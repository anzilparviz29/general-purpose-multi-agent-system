import { Injectable, Logger } from '@nestjs/common';
import { HttpService } from '@nestjs/axios';
import { ConfigService } from '@nestjs/config';
import { firstValueFrom, catchError } from 'rxjs';
import { AxiosError } from 'axios';

export interface ServiceNowIncident {
  number?: string;
  sys_id?: string;
  short_description: string;
  description?: string;
  priority?: string; // 1=Critical, 2=High, 3=Moderate, 4=Low, 5=Planning
  urgency?: string; // 1=High, 2=Medium, 3=Low
  impact?: string; // 1=High, 2=Medium, 3=Low
  category?: string;
  subcategory?: string;
  assignment_group?: string;
  assigned_to?: string;
  state?: string; // 1=New, 2=In Progress, 3=On Hold, 6=Resolved, 7=Closed, 8=Canceled
  caller_id?: string;
  contact_type?: string;
  work_notes?: string;
  close_notes?: string;
  u_maintenance_activity_id?: string; // Custom field to link back to maintenance record
}

export interface CreateIncidentDto {
  maintenanceActivityId: string;
  equipmentName: string;
  maintenanceType: string;
  priority: string;
  description: string;
  technician?: string;
  roboticArmName?: string;
  servoMotorName?: string;
}

export interface UpdateIncidentDto {
  sysId: string;
  state?: string;
  work_notes?: string;
  close_notes?: string;
  resolution_code?: string;
}

@Injectable()
export class ServiceNowService {
  private readonly logger = new Logger(ServiceNowService.name);
  private readonly instanceUrl: string;
  private readonly username: string;
  private readonly password: string;
  private readonly tableApiPath = '/api/now/table/incident';

  constructor(
    private readonly httpService: HttpService,
    private readonly configService: ConfigService,
  ) {
    this.instanceUrl = this.configService.get<string>(
      'SERVICENOW_INSTANCE_URL',
      'https://dev305852.service-now.com',
    );
    this.username = this.configService.get<string>('SERVICENOW_USERNAME', 'admin');
    this.password = this.configService.get<string>('SERVICENOW_PASSWORD', 'ZO$+5Nik9rdM');
  }

  /**
   * Create a new incident in ServiceNow
   */
  async createIncident(data: CreateIncidentDto): Promise<ServiceNowIncident> {
    try {
      const url = `${this.instanceUrl}${this.tableApiPath}`;
      
      // Map maintenance priority to ServiceNow priority
      const priorityMap = {
        CRITICAL: '1',
        HIGH: '2',
        MEDIUM: '3',
        LOW: '4',
      };

      // Map maintenance type to category
      const categoryMap = {
        PREVENTIVE: 'Hardware',
        CORRECTIVE: 'Hardware',
        EMERGENCY: 'Hardware',
        PREDICTIVE: 'Hardware',
        INSPECTION: 'Inquiry / Help',
      };

      const incident: Partial<ServiceNowIncident> = {
        short_description: `${data.maintenanceType} Maintenance: ${data.equipmentName}`,
        description: `Maintenance Activity ID: ${data.maintenanceActivityId}\n\n${data.description}\n\nEquipment: ${data.equipmentName}${data.roboticArmName ? `\nRobotic Arm: ${data.roboticArmName}` : ''}${data.servoMotorName ? `\nServo Motor: ${data.servoMotorName}` : ''}${data.technician ? `\nTechnician: ${data.technician}` : ''}`,
        priority: priorityMap[data.priority] || '3',
        urgency: priorityMap[data.priority] || '3',
        impact: priorityMap[data.priority] || '3',
        category: categoryMap[data.maintenanceType] || 'Hardware',
        state: '2', // In Progress
        contact_type: 'Self-service',
        u_maintenance_activity_id: data.maintenanceActivityId,
      };

      const { data: response } = await firstValueFrom(
        this.httpService
          .post<{ result: ServiceNowIncident }>(url, incident, {
            auth: {
              username: this.username,
              password: this.password,
            },
            headers: {
              'Content-Type': 'application/json',
              Accept: 'application/json',
            },
          })
          .pipe(
            catchError((error: AxiosError) => {
              this.logger.error('Failed to create ServiceNow incident', {
                error: error.response?.data || error.message,
                status: error.response?.status,
              });
              throw new Error(`ServiceNow API error: ${error.message}`);
            }),
          ),
      );

      this.logger.log(`Created ServiceNow incident: ${response.result.number}`);
      return response.result;
    } catch (error) {
      this.logger.error('Error creating ServiceNow incident', error);
      throw error;
    }
  }

  /**
   * Update an existing incident in ServiceNow
   */
  async updateIncident(data: UpdateIncidentDto): Promise<ServiceNowIncident> {
    try {
      const url = `${this.instanceUrl}${this.tableApiPath}/${data.sysId}`;

      const updateData: Partial<ServiceNowIncident> = {};
      if (data.state) updateData.state = data.state;
      if (data.work_notes) updateData.work_notes = data.work_notes;
      if (data.close_notes) updateData.close_notes = data.close_notes;

      const { data: response } = await firstValueFrom(
        this.httpService
          .patch<{ result: ServiceNowIncident }>(url, updateData, {
            auth: {
              username: this.username,
              password: this.password,
            },
            headers: {
              'Content-Type': 'application/json',
              Accept: 'application/json',
            },
          })
          .pipe(
            catchError((error: AxiosError) => {
              this.logger.error('Failed to update ServiceNow incident', {
                error: error.response?.data || error.message,
                status: error.response?.status,
              });
              throw new Error(`ServiceNow API error: ${error.message}`);
            }),
          ),
      );

      this.logger.log(`Updated ServiceNow incident: ${response.result.number}`);
      return response.result;
    } catch (error) {
      this.logger.error('Error updating ServiceNow incident', error);
      throw error;
    }
  }

  /**
   * Get incident details from ServiceNow
   */
  async getIncident(sysId: string): Promise<ServiceNowIncident> {
    try {
      const url = `${this.instanceUrl}${this.tableApiPath}/${sysId}`;

      const { data: response } = await firstValueFrom(
        this.httpService
          .get<{ result: ServiceNowIncident }>(url, {
            auth: {
              username: this.username,
              password: this.password,
            },
            headers: {
              Accept: 'application/json',
            },
          })
          .pipe(
            catchError((error: AxiosError) => {
              this.logger.error('Failed to get ServiceNow incident', {
                error: error.response?.data || error.message,
                status: error.response?.status,
              });
              throw new Error(`ServiceNow API error: ${error.message}`);
            }),
          ),
      );

      return response.result;
    } catch (error) {
      this.logger.error('Error getting ServiceNow incident', error);
      throw error;
    }
  }

  /**
   * Close an incident in ServiceNow
   */
  async closeIncident(sysId: string, closeNotes: string): Promise<ServiceNowIncident> {
    return this.updateIncident({
      sysId,
      state: '6', // Resolved
      close_notes: closeNotes,
    });
  }

  /**
   * Cancel an incident in ServiceNow
   */
  async cancelIncident(sysId: string, cancelNotes: string): Promise<ServiceNowIncident> {
    return this.updateIncident({
      sysId,
      state: '8', // Canceled
      close_notes: cancelNotes,
    });
  }

  /**
   * Add work notes to an incident
   */
  async addWorkNotes(sysId: string, notes: string): Promise<ServiceNowIncident> {
    return this.updateIncident({
      sysId,
      work_notes: notes,
    });
  }

  /**
   * Build incident URL for direct access
   */
  buildIncidentUrl(sysId: string): string {
    return `${this.instanceUrl}/incident.do?sys_id=${sysId}`;
  }
}
