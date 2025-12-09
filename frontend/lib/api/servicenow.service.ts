import { apiClient } from './client';

export interface ServiceNowIncident {
  number?: string;
  sys_id?: string;
  short_description: string;
  description?: string;
  priority?: string;
  urgency?: string;
  impact?: string;
  category?: string;
  subcategory?: string;
  assignment_group?: string;
  assigned_to?: string;
  state?: string;
  caller_id?: string;
  contact_type?: string;
  work_notes?: string;
  close_notes?: string;
  close_code?: string;
  u_maintenance_activity_id?: string;
}

export interface CreateIncidentDto {
  maintenanceActivityId?: string;
  equipmentName: string;
  maintenanceType: string;
  priority: string;
  description: string;
  technician?: string;
  roboticArmName?: string;
  servoMotorName?: string;
}

export interface CreateIncidentManualDto {
  short_description: string;
  description: string;
  priority: string;
  urgency?: string;
  impact?: string;
  category?: string;
  subcategory?: string;
  assignment_group?: string;
  caller_id?: string;
}

export const serviceNowService = {
  /**
   * Create incident from maintenance activity
   */
  async createFromMaintenance(data: CreateIncidentDto) {
    const response = await apiClient.post('/servicenow/create-incident', data);
    return response.data;
  },

  /**
   * Create incident manually
   */
  async createManual(data: CreateIncidentManualDto) {
    const response = await apiClient.post('/servicenow/create-manual', data);
    return response.data;
  },

  /**
   * Update incident status
   */
  async updateIncident(sysId: string, data: {
    state?: string;
    work_notes?: string;
    close_notes?: string;
    close_code?: string;
  }) {
    const response = await apiClient.patch(`/servicenow/update-incident`, {
      sysId,
      ...data,
    });
    return response.data;
  },

  /**
   * Get incident by sys_id
   */
  async getIncident(sysId: string) {
    const response = await apiClient.get(`/servicenow/incident/${sysId}`);
    return response.data;
  },

  /**
   * Sync maintenance with ServiceNow
   */
  async syncMaintenance(maintenanceActivityId: string) {
    const response = await apiClient.post('/servicenow/sync-maintenance', {
      maintenanceActivityId,
    });
    return response.data;
  },
};
