import { PartialType } from '@nestjs/mapped-types';
import { CreateServoMotorDto } from './create-servo-motor.dto';

/**
 * Data Transfer Object for updating a servo motor
 * Extends CreateServoMotorDto with all fields optional
 */
export class UpdateServoMotorDto extends PartialType(CreateServoMotorDto) {}
