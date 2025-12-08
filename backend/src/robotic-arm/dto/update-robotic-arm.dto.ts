import { PartialType } from '@nestjs/mapped-types';
import { CreateRoboticArmDto } from './create-robotic-arm.dto';

/**
 * Data Transfer Object for updating a robotic arm
 * All fields are optional using PartialType utility
 */
export class UpdateRoboticArmDto extends PartialType(CreateRoboticArmDto) {}
