import { MaintenanceType, MaintenanceStatus, MaintenancePriority } from '@prisma/client';

export class MaintenanceRecord {
  id: string;
  activityId: string;
  
  servoMotorId?: string | null;
  roboticArmId?: string | null;
  equipmentName: string;
  
  type: MaintenanceType;
  status: MaintenanceStatus;
  priority: MaintenancePriority;
  
  scheduledDate: Date;
  startedAt?: Date | null;
  completedAt?: Date | null;
  dueDate?: Date | null;
  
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
  
  nextMaintenanceDate?: Date | null;
  
  checklistCompleted: boolean;
  documentationUrl?: string | null;
  
  createdAt: Date;
  updatedAt: Date;
}
