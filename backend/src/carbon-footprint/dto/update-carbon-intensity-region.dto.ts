import { IsString, IsOptional } from 'class-validator';

export class UpdateCarbonIntensityRegionDto {
  @IsString()
  @IsOptional()
  region?: string;
}