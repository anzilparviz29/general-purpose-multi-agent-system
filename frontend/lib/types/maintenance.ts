export enum MaintenanceType {
  PREVENTIVE = 'PREVENTIVE',
  CORRECTIVE = 'CORRECTIVE',
  EMERGENCY = 'EMERGENCY',
  PREDICTIVE = 'PREDICTIVE',
  INSPECTION = 'INSPECTION',
}

export enum MaintenanceStatus {
  SCHEDULED = 'SCHEDULED',
  IN_PROGRESS = 'IN_PROGRESS',
  COMPLETED = 'COMPLETED',
  CANCELLED = 'CANCELLED',
  OVERDUE = 'OVERDUE',
  ON_HOLD = 'ON_HOLD',
}

export enum MaintenancePriority {
  CRITICAL = 'CRITICAL',
  HIGH = 'HIGH',
  MEDIUM = 'MEDIUM',
  LOW = 'LOW',
}

export interface MaintenanceRecord {
  id: string;
  activityId: string;
  
  servoMotorId?: string | null;
  roboticArmId?: string | null;
  equipmentName: string;
  
  type: MaintenanceType;
  status: MaintenanceStatus;
  priority: MaintenancePriority;
  
  scheduledDate: string;
  startedAt?: string | null;
  completedAt?: string | null;
  dueDate?: string | null;
  
  downtimeHours?: number | null;
  estimatedDowntimeHours?: number | null;
  
  technician?: string | null;
  technicianId?: string | null;
  
  description: string;
  notes?: string | null;
  issueReported?: string | null;
  rootCause?: string | null;
  actionsTaken?: string | null;
  
  partsReplaced?: string | null;
  laborCost?: number | null;
  partsCost?: number | null;
  totalCost?: number | null;
  
  failureOccurred: boolean;
  timeToRepairHours?: number | null;
  timeSinceLastFailure?: number | null;
  
  nextMaintenanceDate?: string | null;
  
  checklistCompleted: boolean;
  documentationUrl?: string | null;
  
  createdAt: string;
  updatedAt: string;
  
  // Relations
  servoMotor?: {
    id: string;
    motorId: string;
    motorName: string;
    jointPosition: string;
  } | null;
  
  roboticArm?: {
    id: string;
    name: string;
    model: string;
  } | null;
}

export interface CreateMaintenanceRecordDto {
  activityId: string;
  servoMotorId?: string;
  roboticArmId?: string;
  equipmentName: string;
  type: MaintenanceType;
  status?: MaintenanceStatus;
  priority?: MaintenancePriority;
  scheduledDate: string;
  startedAt?: string;
  completedAt?: string;
  dueDate?: string;
  downtimeHours?: number;
  estimatedDowntimeHours?: number;
  technician?: string;
  technicianId?: string;
  description: string;
  notes?: string;
  issueReported?: string;
  rootCause?: string;
  actionsTaken?: string;
  partsReplaced?: string;
  laborCost?: number;
  partsCost?: number;
  totalCost?: number;
  failureOccurred?: boolean;
  timeToRepairHours?: number;
  timeSinceLastFailure?: number;
  nextMaintenanceDate?: string;
  checklistCompleted?: boolean;
  documentationUrl?: string;
}

export interface MaintenanceMetrics {
  mtbf: number; // Mean Time Between Failures (hours)
  mttr: number; // Mean Time To Repair (hours)
  availability: number; // Availability percentage
  totalMaintenanceActivities: number;
  completedActivities: number;
  failureCount: number;
  totalDowntime: number;
  totalCost: number;
  avgResponseTime: number;
  avgCompletionTime: number;
  firstTimeFixRate: number;
  preventiveCompliance: number;
}

export interface MaintenanceSummary {
  total: number;
  completed: number;
  inProgress: number;
  scheduled: number;
  overdue: number;
  cancelled: number;
  preventive: number;
  corrective: number;
  emergency: number;
  predictive: number;
  inspection: number;
  totalDowntime: number;
  totalCost: number;
  avgDowntime: number;
}

export interface MaintenanceFilters {
  status?: MaintenanceStatus;
  type?: MaintenanceType;
  servoMotorId?: string;
  roboticArmId?: string;
  startDate?: string;
  endDate?: string;
}
