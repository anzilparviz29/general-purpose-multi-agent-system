import {
  IsString,
  IsNotEmpty,
  IsNumber,
  Min,
  Max,
} from 'class-validator';
import { Transform } from 'class-transformer';

/**
 * Data Transfer Object for creating telemetry data
 * Implements validation for sensor readings
 */
export class CreateTelemetryDataDto {
  @IsString()
  @IsNotEmpty()
  @Transform(({ value }) => value?.trim())
  servoMotorId: string;

  @IsNumber()
  @Min(0)
  @Max(10000)
  speed: number; // RPM

  @IsNumber()
  @Min(0)
  @Max(100)
  vibration: number; // mm/s

  @IsNumber()
  @Min(-50)
  @Max(200)
  temperature: number; // Celsius

  @IsNumber()
  @Min(0)
  @Max(50)
  current: number; // Amperes

  @IsNumber()
  @Min(0)
  @Max(100)
  voltage: number; // Volts

  @IsNumber()
  @Min(0)
  @Max(5000)
  power: number; // Watts
}
