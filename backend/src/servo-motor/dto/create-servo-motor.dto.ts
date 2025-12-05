import {
  IsString,
  IsNotEmpty,
  IsOptional,
  IsNumber,
  IsDateString,
  Length,
  Matches,
  Min,
  Max,
  IsIn,
} from 'class-validator';
import { Transform } from 'class-transformer';

/**
 * Data Transfer Object for creating a new servo motor
 * Implements validation using class-validator decorators
 * Follows secure API design practices with input sanitization
 */
export class CreateServoMotorDto {
  @IsString()
  @IsNotEmpty()
  @Length(3, 50)
  @Matches(/^[A-Z0-9-]+$/i, {
    message: 'Motor ID must contain only letters, numbers, and hyphens',
  })
  @Transform(({ value }) => value?.trim())
  motorId: string;

  @IsString()
  @IsNotEmpty()
  @Length(3, 100)
  @Transform(({ value }) => value?.trim())
  motorName: string;

  @IsString()
  @IsNotEmpty()
  @Transform(({ value }) => value?.trim())
  roboticArmId: string;

  @IsString()
  @IsNotEmpty()
  @IsIn(['J1', 'J2', 'J3', 'J4', 'J5', 'J6'], {
    message: 'Joint position must be one of: J1, J2, J3, J4, J5, J6',
  })
  jointPosition: string;

  @IsString()
  @IsNotEmpty()
  @Length(2, 100)
  @Transform(({ value }) => value?.trim())
  model: string;

  @Transform(({ value }) => {
    if (!value || value.trim() === '') return undefined;
    return value.trim();
  })
  @IsOptional()
  @IsString()
  @Length(2, 100)
  manufacturer?: string;

  @IsNumber()
  @IsOptional()
  @Min(0)
  @Max(1000)
  maxTorque?: number;

  @IsNumber()
  @IsOptional()
  @Min(0)
  @Max(10000)
  maxSpeed?: number;

  @Transform(({ value }) => {
    if (!value || value.trim() === '') return undefined;
    return value.trim();
  })
  @IsOptional()
  @IsString()
  @Length(2, 50)
  @Matches(/^[\d.]+\s*[A-Z\s]*$/i, {
    message: 'Rated voltage must be a valid voltage specification (e.g., 24V DC)',
  })
  ratedVoltage?: string;

  @Transform(({ value }) => {
    if (!value || value.trim() === '') return undefined;
    return value.trim();
  })
  @IsOptional()
  @IsString()
  @Length(2, 50)
  @Matches(/^[\d.]+[A-Z\s]*$/i, {
    message: 'Rated current must be a valid current specification (e.g., 3.5A)',
  })
  ratedCurrent?: string;

  @Transform(({ value }) => {
    if (!value || value.trim() === '') return undefined;
    return value.trim();
  })
  @IsOptional()
  @IsString()
  @Length(2, 50)
  @Matches(/^[\d]+\s*[a-zA-Z]+$/i, {
    message: 'Encoder resolution must be a valid specification (e.g., 4096 ppr)',
  })
  encoderResolution?: string;

  @Transform(({ value }) => {
    if (!value || value.trim() === '') return undefined;
    return value.trim();
  })
  @IsOptional()
  @IsString()
  @Length(2, 50)
  @Matches(/^[\d]+\s*:\s*[\d]+$/i, {
    message: 'Gear ratio must be a valid ratio (e.g., 100:1)',
  })
  gearRatio?: string;

  @Transform(({ value }) => {
    if (!value || value.trim() === '') return undefined;
    return value.trim();
  })
  @IsOptional()
  @IsString()
  @Length(3, 100)
  @Matches(/^[A-Z0-9-]+$/i, {
    message: 'Serial number must contain only letters, numbers, and hyphens',
  })
  serialNumber?: string;

  @IsDateString()
  @IsOptional()
  installationDate?: string;

  @Transform(({ value }) => {
    if (!value || value.trim() === '') return undefined;
    return value.trim();
  })
  @IsOptional()
  @IsString()
  @Length(0, 1000)
  notes?: string;

  // Lifecycle & Maintenance Fields
  @IsNumber()
  @IsOptional()
  @Min(1)
  @Max(300000) // Max 300,000 hours (~34 years)
  expectedLifespanHours?: number;

  @IsNumber()
  @IsOptional()
  @Min(1)
  @Max(50000) // Max 50,000 hours between maintenance
  maintenanceIntervalHours?: number;

  @IsDateString()
  @IsOptional()
  lastMaintenanceDate?: string;

  // Operating Specifications
  @IsNumber()
  @IsOptional()
  @Min(-50)
  @Max(200) // Operating temperature range in Celsius
  operatingTempMin?: number;

  @IsNumber()
  @IsOptional()
  @Min(-50)
  @Max(200)
  operatingTempMax?: number;

  @Transform(({ value }) => {
    if (!value || value.trim() === '') return undefined;
    return value.trim();
  })
  @IsOptional()
  @IsString()
  @IsIn(['S1', 'S2', 'S3', 'S4', 'S5', 'S6', 'S7', 'S8', 'S9'], {
    message: 'Duty cycle must be one of: S1, S2, S3, S4, S5, S6, S7, S8, S9',
  })
  dutyCycle?: string;

  @IsNumber()
  @IsOptional()
  @Min(0)
  @Max(100) // Percentage
  maxContinuousLoad?: number;

  // Monitoring & Safety
  @IsNumber()
  @IsOptional()
  @Min(0)
  @Max(1000) // Vibration threshold in mm/s
  vibrationThreshold?: number;

  @IsNumber()
  @IsOptional()
  @Min(1)
  @Max(20000) // Lubrication interval in hours
  lubricationIntervalHours?: number;

  // Warranty & Support
  @IsDateString()
  @IsOptional()
  warrantyExpiryDate?: string;

  // Advanced Features
  @Transform(({ value }) => {
    if (!value || value.trim() === '') return undefined;
    return value.trim();
  })
  @IsOptional()
  @IsString()
  @Length(2, 100)
  sensorPackageType?: string;

  @Transform(({ value }) => {
    if (!value || value.trim() === '') return undefined;
    return value.trim();
  })
  @IsOptional()
  @IsString()
  @Length(1, 50)
  @Matches(/^[a-zA-Z0-9.-]+$/, {
    message: 'Firmware version must contain only letters, numbers, dots, and hyphens',
  })
  firmwareVersion?: string;

  @Transform(({ value }) => {
    if (!value || value.trim() === '') return undefined;
    return value.trim();
  })
  @IsOptional()
  @IsString()
  @Length(3, 100)
  digitalTwinId?: string;

  @Transform(({ value }) => {
    if (!value || value.trim() === '') return undefined;
    return value.trim();
  })
  @IsOptional()
  @IsString()
  @Length(3, 200)
  environmentalProfile?: string;

  @Transform(({ value }) => {
    if (!value || value.trim() === '') return undefined;
    return value.trim();
  })
  @IsOptional()
  @IsString()
  @IsIn(['CRITICAL', 'HIGH', 'MEDIUM', 'LOW'], {
    message: 'Criticality level must be one of: CRITICAL, HIGH, MEDIUM, LOW',
  })
  criticalityLevel?: string;
}
