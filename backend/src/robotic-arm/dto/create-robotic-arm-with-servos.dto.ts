import { Type } from 'class-transformer';
import {
  IsArray,
  IsOptional,
  ValidateNested,
  IsString,
  IsNotEmpty,
  IsNumber,
  IsIn,
  Length,
  Matches,
  Min,
  Max,
} from 'class-validator';
import { CreateRoboticArmDto } from './create-robotic-arm.dto';

/**
 * DTO for creating a servo motor within a robotic arm creation request
 * Omits roboticArmId since it will be automatically associated with the parent arm
 */
export class CreateServoMotorNestedDto {
  @IsString()
  @IsNotEmpty()
  @Length(3, 50)
  @Matches(/^[A-Z0-9-]+$/i, {
    message: 'Motor ID must contain only letters, numbers, and hyphens',
  })
  motorId: string;

  @IsString()
  @IsNotEmpty()
  @Length(3, 100)
  motorName: string;

  @IsString()
  @IsNotEmpty()
  @IsIn(['J1', 'J2', 'J3', 'J4', 'J5', 'J6'], {
    message: 'Joint position must be one of: J1, J2, J3, J4, J5, J6',
  })
  jointPosition: string;

  @IsString()
  @IsNotEmpty()
  @Length(2, 100)
  model: string;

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

  @IsOptional()
  @IsString()
  @Length(2, 50)
  @Matches(/^[\d.]+\s*[A-Z\s]*$/i, {
    message: 'Rated voltage must be a valid voltage specification (e.g., 24V DC)',
  })
  ratedVoltage?: string;

  @IsOptional()
  @IsString()
  @Length(2, 50)
  @Matches(/^[\d.]+[A-Z\s]*$/i, {
    message: 'Rated current must be a valid current specification (e.g., 3.5A)',
  })
  ratedCurrent?: string;

  @IsOptional()
  @IsString()
  @Length(2, 50)
  encoderResolution?: string;

  @IsOptional()
  @IsString()
  @Length(2, 50)
  gearRatio?: string;

  @IsOptional()
  @IsString()
  @Length(5, 50)
  serialNumber?: string;

  @IsOptional()
  @IsString()
  @Length(0, 500)
  notes?: string;
}

/**
 * DTO for creating a robotic arm with nested servo motors
 * Extends the base CreateRoboticArmDto and adds servo motors array
 */
export class CreateRoboticArmWithServosDto extends CreateRoboticArmDto {
  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => CreateServoMotorNestedDto)
  servoMotors?: CreateServoMotorNestedDto[];
}
