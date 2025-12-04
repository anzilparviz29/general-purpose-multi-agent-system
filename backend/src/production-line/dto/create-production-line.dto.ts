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
import { LineStatus } from '../enums/line-status.enum';

/**
 * Data Transfer Object for creating a new production line
 * Implements validation using class-validator decorators
 * Follows NestJS best practices for input validation and security
 */
export class CreateProductionLineDto {
  @IsString()
  @IsNotEmpty()
  @Length(3, 50)
  @Matches(/^[a-z0-9-]+$/, {
    message: 'Line ID must contain only lowercase letters, numbers, and hyphens',
  })
  lineId: string;

  @IsString()
  @IsNotEmpty()
  @Length(3, 200)
  lineName: string;

  @IsString()
  @IsNotEmpty()
  @Length(2, 100)
  lineType: string;

  @IsEnum(LineStatus)
  @IsOptional()
  status?: LineStatus;

  @IsString()
  @IsNotEmpty()
  @Length(3, 300)
  location: string;

  @IsNumber()
  @Min(1)
  @Max(100000)
  targetOutput: number;

  @IsNumber()
  @IsOptional()
  @Min(0)
  @Max(100000)
  currentOutput?: number;

  @IsNumber()
  @IsOptional()
  @Min(0)
  @Max(100)
  efficiency?: number;

  @IsNumber()
  @IsOptional()
  @Min(1)
  @Max(100)
  numberOfStations?: number;

  @IsString()
  @IsOptional()
  @Length(3, 50)
  shiftSchedule?: string;

  @IsString()
  @IsOptional()
  @Length(2, 200)
  supervisor?: string;

  @IsDateString()
  @IsOptional()
  commissionDate?: string;

  @IsString()
  @IsOptional()
  @Length(0, 2000)
  specifications?: string;
}
