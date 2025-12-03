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
}
