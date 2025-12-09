import { ServoMotor } from '@prisma/client';

/**
 * Entity class for ServoMotor
 * Represents the servo motor data structure
 */
export class ServoMotorEntity implements ServoMotor {
  id: string;
  motorId: string;
  motorName: string;
  roboticArmId: string;
  jointPosition: string;
  model: string;
  manufacturer: string | null;
  maxTorque: number | null;
  maxSpeed: number | null;
  ratedVoltage: string | null;
  ratedCurrent: string | null;
  encoderResolution: string | null;
  gearRatio: string | null;
  serialNumber: string | null;
  installationDate: Date | null;
  notes: string | null;
  
  // Lifecycle & Maintenance Fields
  expectedLifespanHours: number | null;
  maintenanceIntervalHours: number | null;
  lastMaintenanceDate: Date | null;
  
  // Operating Specifications
  operatingTempMin: number | null;
  operatingTempMax: number | null;
  dutyCycle: string | null;
  maxContinuousLoad: number | null;
  
  // Monitoring & Safety
  vibrationThreshold: number | null;
  lubricationIntervalHours: number | null;
  
  // Warranty & Support
  warrantyExpiryDate: Date | null;
  
  // Advanced Features
  sensorPackageType: string | null;
  firmwareVersion: string | null;
  digitalTwinId: string | null;
  environmentalProfile: string | null;
  criticalityLevel: string | null;
  
  // Carbon Footprint Tracking
  totalCarbonFootprintKg: number | null;
  lastCarbonCalculationAt: Date | null;
  carbonIntensityRegion: string | null;
  
  // AI Control & Speed Management
  aiControlEnabled: boolean;
  currentSpeed: number | null;
  targetSpeed: number | null;
  speedAdjustmentReason: string | null;
  lastSpeedAdjustment: Date | null;
  anomalyDetected: boolean;
  anomalyType: string | null;
  anomalySeverity: string | null;
  lastAnomalyDetection: Date | null;
  
  createdAt: Date;
  updatedAt: Date;
}
