import {
  IsString,
  IsNotEmpty,
  IsEnum,
  IsOptional,
  IsNumber,
  IsDateString,
  Min,
  Max,
  Length,
  Matches,
} from 'class-validator';
import { ArmStatus } from '../enums/arm-status.enum';

/**
 * Data Transfer Object for creating a new robotic arm
 * Implements validation using class-validator decorators
 */
export class CreateRoboticArmDto {
  @IsString()
  @IsNotEmpty()
  @Length(3, 100)
  name: string;

  @IsString()
  @IsNotEmpty()
  @Length(2, 100)
  model: string;

  @IsString()
  @IsNotEmpty()
  @Length(2, 100)
  manufacturer: string;

  @IsString()
  @IsNotEmpty()
  @Matches(/^[A-Z0-9-]+$/, {
    message: 'Serial number must contain only uppercase letters, numbers, and hyphens',
  })
  serialNumber: string;

  @IsEnum(ArmStatus)
  @IsOptional()
  status?: ArmStatus;

  @IsDateString()
  @IsNotEmpty()
  installationDate: string;

  @IsDateString()
  @IsOptional()
  lastMaintenanceAt?: string;

  @IsNumber()
  @Min(0)
  @IsOptional()
  operationalHours?: number;

  @IsNumber()
  @Min(0)
  @Max(10000)
  maxReach: number;

  @IsNumber()
  @Min(0)
  @Max(5000)
  payload: number;

  @IsNumber()
  @Min(0)
  @Max(10)
  repeatability: number;

  @IsString()
  @IsOptional()
  @Matches(/^IP\d{2}$/, {
    message: 'IP rating must be in format IP## (e.g., IP65)',
  })
  ipRating?: string;

  @IsNumber()
  @Min(0)
  @Max(1000)
  voltage: number;

  @IsNumber()
  @Min(0)
  @Max(100000)
  powerConsumption: number;

  @IsString()
  @IsNotEmpty()
  @Length(2, 200)
  location: string;

  @IsString()
  @IsOptional()
  @Length(0, 1000)
  description?: string;
}
