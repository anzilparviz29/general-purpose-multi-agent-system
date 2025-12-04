import { PartialType } from '@nestjs/mapped-types';
import { CreateProductionLineDto } from './create-production-line.dto';

/**
 * Data Transfer Object for updating an existing production line
 * Extends CreateProductionLineDto with all fields optional using PartialType
 * Follows NestJS best practices for update operations
 */
export class UpdateProductionLineDto extends PartialType(CreateProductionLineDto) {}
