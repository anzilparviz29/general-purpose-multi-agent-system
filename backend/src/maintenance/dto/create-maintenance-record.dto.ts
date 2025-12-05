import { IsString, IsNotEmpty, IsOptional, IsEnum, IsDateString, IsNumber, IsBoolean, Min } from 'class-validator';
import { MaintenanceType, MaintenanceStatus, MaintenancePriority } from '@prisma/client';

export class CreateMaintenanceRecordDto {
  @IsString()
  @IsNotEmpty()
  activityId: string;

  @IsString()
  @IsOptional()
  servoMotorId?: string;

  @IsString()
  @IsOptional()
  roboticArmId?: string;

  @IsString()
  @IsNotEmpty()
  equipmentName: string;

  @IsEnum(MaintenanceType)
  @IsNotEmpty()
  type: MaintenanceType;

  @IsEnum(MaintenanceStatus)
  @IsOptional()
  status?: MaintenanceStatus;

  @IsEnum(MaintenancePriority)
  @IsOptional()
  priority?: MaintenancePriority;

  @IsDateString()
  @IsNotEmpty()
  scheduledDate: string;

  @IsDateString()
  @IsOptional()
  startedAt?: string;

  @IsDateString()
  @IsOptional()
  completedAt?: string;

  @IsDateString()
  @IsOptional()
  dueDate?: string;

  @IsNumber()
  @IsOptional()
  @Min(0)
  downtimeHours?: number;

  @IsNumber()
  @IsOptional()
  @Min(0)
  estimatedDowntimeHours?: number;

  @IsString()
  @IsOptional()
  technician?: string;

  @IsString()
  @IsOptional()
  technicianId?: string;

  @IsString()
  @IsNotEmpty()
  description: string;

  @IsString()
  @IsOptional()
  notes?: string;

  @IsString()
  @IsOptional()
  issueReported?: string;

  @IsString()
  @IsOptional()
  rootCause?: string;

  @IsString()
  @IsOptional()
  actionsTaken?: string;

  @IsString()
  @IsOptional()
  partsReplaced?: string;

  @IsNumber()
  @IsOptional()
  @Min(0)
  laborCost?: number;

  @IsNumber()
  @IsOptional()
  @Min(0)
  partsCost?: number;

  @IsNumber()
  @IsOptional()
  @Min(0)
  totalCost?: number;

  @IsBoolean()
  @IsOptional()
  failureOccurred?: boolean;

  @IsNumber()
  @IsOptional()
  @Min(0)
  timeToRepairHours?: number;

  @IsNumber()
  @IsOptional()
  @Min(0)
  timeSinceLastFailure?: number;

  @IsDateString()
  @IsOptional()
  nextMaintenanceDate?: string;

  @IsBoolean()
  @IsOptional()
  checklistCompleted?: boolean;

  @IsString()
  @IsOptional()
  documentationUrl?: string;
}
