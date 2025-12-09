import {
  MaintenanceRecord,
  CreateMaintenanceRecordDto,
  MaintenanceMetrics,
  MaintenanceSummary,
  MaintenanceFilters,
} from '../types/maintenance';

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001';

export const maintenanceService = {
  /**
   * Get all maintenance records with optional filters
   */
  async getAll(filters?: MaintenanceFilters): Promise<MaintenanceRecord[]> {
    const params = new URLSearchParams();
    
    if (filters?.status) params.append('status', filters.status);
    if (filters?.type) params.append('type', filters.type);
    if (filters?.servoMotorId) params.append('servoMotorId', filters.servoMotorId);
    if (filters?.roboticArmId) params.append('roboticArmId', filters.roboticArmId);
    if (filters?.startDate) params.append('startDate', filters.startDate);
    if (filters?.endDate) params.append('endDate', filters.endDate);
    
    const queryString = params.toString();
    const url = `${API_BASE_URL}/maintenance${queryString ? `?${queryString}` : ''}`;
    
    const response = await fetch(url);
    if (!response.ok) {
      throw new Error('Failed to fetch maintenance records');
    }
    return response.json();
  },

  /**
   * Get a single maintenance record by ID
   */
  async getById(id: string): Promise<MaintenanceRecord> {
    const response = await fetch(`${API_BASE_URL}/maintenance/${id}`);
    if (!response.ok) {
      throw new Error('Failed to fetch maintenance record');
    }
    return response.json();
  },

  /**
   * Create a new maintenance record
   */
  async create(data: CreateMaintenanceRecordDto): Promise<MaintenanceRecord> {
    const response = await fetch(`${API_BASE_URL}/maintenance`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(data),
    });
    
    if (!response.ok) {
      throw new Error('Failed to create maintenance record');
    }
    return response.json();
  },

  /**
   * Update a maintenance record
   */
  async update(id: string, data: Partial<CreateMaintenanceRecordDto>): Promise<MaintenanceRecord> {
    const response = await fetch(`${API_BASE_URL}/maintenance/${id}`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(data),
    });
    
    if (!response.ok) {
      throw new Error('Failed to update maintenance record');
    }
    return response.json();
  },

  /**
   * Delete a maintenance record
   */
  async delete(id: string): Promise<void> {
    const response = await fetch(`${API_BASE_URL}/maintenance/${id}`, {
      method: 'DELETE',
    });
    
    if (!response.ok) {
      throw new Error('Failed to delete maintenance record');
    }
  },

  /**
   * Get maintenance summary/statistics
   */
  async getSummary(filters?: { startDate?: string; endDate?: string }): Promise<MaintenanceSummary> {
    const params = new URLSearchParams();
    
    if (filters?.startDate) params.append('startDate', filters.startDate);
    if (filters?.endDate) params.append('endDate', filters.endDate);
    
    const queryString = params.toString();
    const url = `${API_BASE_URL}/maintenance/summary${queryString ? `?${queryString}` : ''}`;
    
    const response = await fetch(url);
    if (!response.ok) {
      throw new Error('Failed to fetch maintenance summary');
    }
    return response.json();
  },

  /**
   * Get upcoming maintenance activities
   */
  async getUpcoming(daysAhead = 30): Promise<MaintenanceRecord[]> {
    const response = await fetch(`${API_BASE_URL}/maintenance/upcoming?days=${daysAhead}`);
    if (!response.ok) {
      throw new Error('Failed to fetch upcoming maintenance');
    }
    return response.json();
  },

  /**
   * Get maintenance metrics for a servo motor
   */
  async getServoMotorMetrics(servoMotorId: string): Promise<MaintenanceMetrics> {
    const response = await fetch(`${API_BASE_URL}/maintenance/metrics/servo-motor/${servoMotorId}`);
    if (!response.ok) {
      throw new Error('Failed to fetch servo motor metrics');
    }
    return response.json();
  },

  /**
   * Get maintenance metrics for a robotic arm
   */
  async getRoboticArmMetrics(roboticArmId: string): Promise<MaintenanceMetrics> {
    const response = await fetch(`${API_BASE_URL}/maintenance/metrics/robotic-arm/${roboticArmId}`);
    if (!response.ok) {
      throw new Error('Failed to fetch robotic arm metrics');
    }
    return response.json();
  },

  /**
   * Calculate MTBF for a servo motor
   */
  async getServoMotorMTBF(servoMotorId: string): Promise<number> {
    const response = await fetch(`${API_BASE_URL}/maintenance/mtbf/servo-motor/${servoMotorId}`);
    if (!response.ok) {
      throw new Error('Failed to fetch MTBF');
    }
    return response.json();
  },

  /**
   * Calculate MTBF for a robotic arm
   */
  async getRoboticArmMTBF(roboticArmId: string): Promise<number> {
    const response = await fetch(`${API_BASE_URL}/maintenance/mtbf/robotic-arm/${roboticArmId}`);
    if (!response.ok) {
      throw new Error('Failed to fetch MTBF');
    }
    return response.json();
  },

  /**
   * Calculate MTTR for a servo motor
   */
  async getServoMotorMTTR(servoMotorId: string): Promise<number> {
    const response = await fetch(`${API_BASE_URL}/maintenance/mttr/servo-motor/${servoMotorId}`);
    if (!response.ok) {
      throw new Error('Failed to fetch MTTR');
    }
    return response.json();
  },

  /**
   * Calculate MTTR for a robotic arm
   */
  async getRoboticArmMTTR(roboticArmId: string): Promise<number> {
    const response = await fetch(`${API_BASE_URL}/maintenance/mttr/robotic-arm/${roboticArmId}`);
    if (!response.ok) {
      throw new Error('Failed to fetch MTTR');
    }
    return response.json();
  },

  /**
   * Calculate availability for a servo motor
   */
  async getServoMotorAvailability(servoMotorId: string): Promise<number> {
    const response = await fetch(`${API_BASE_URL}/maintenance/availability/servo-motor/${servoMotorId}`);
    if (!response.ok) {
      throw new Error('Failed to fetch availability');
    }
    return response.json();
  },

  /**
   * Calculate availability for a robotic arm
   */
  async getRoboticArmAvailability(roboticArmId: string): Promise<number> {
    const response = await fetch(`${API_BASE_URL}/maintenance/availability/robotic-arm/${roboticArmId}`);
    if (!response.ok) {
      throw new Error('Failed to fetch availability');
    }
    return response.json();
  },

  /**
   * Update overdue maintenance records
   * Automatically updates status to OVERDUE for records past their due date
   */
  async updateOverdueRecords(): Promise<{ updated: number; records: any[] }> {
    const response = await fetch(`${API_BASE_URL}/maintenance/update-overdue`, {
      method: 'POST',
    });
    if (!response.ok) {
      throw new Error('Failed to update overdue records');
    }
    return response.json();
  },
};
