import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Query,
  Delete,
  HttpCode,
  HttpStatus,
  UseGuards,
  Logger,
} from '@nestjs/common';
import { RoboticArmService } from './robotic-arm.service';
import { CreateRoboticArmDto } from './dto/create-robotic-arm.dto';
import { UpdateRoboticArmDto } from './dto/update-robotic-arm.dto';
import { RoboticArmEntity } from './entities/robotic-arm.entity';

/**
 * Controller handling HTTP requests for Robotic Arm resource
 * Implements RESTful API design principles with proper HTTP methods and status codes
 * 
 * Security: All endpoints should be protected with authentication guards in production
 * @example @UseGuards(JwtAuthGuard, RolesGuard)
 */
@Controller('robotic-arms')
export class RoboticArmController {
  private readonly logger = new Logger(RoboticArmController.name);

  constructor(private readonly roboticArmService: RoboticArmService) {}

  /**
   * Create a new robotic arm (with optional servo motors)
   * POST /robotic-arms
   * 
   * Supports two modes:
   * 1. Basic mode: Creates only the robotic arm (original functionality)
   * 2. Extended mode: Creates robotic arm with nested servo motors
   * 
   * @param createDto - Validated DTO containing robotic arm details and optional servo motors
   * @returns The created robotic arm entity
   * @response 201 - Successfully created
   * @response 400 - Validation error
   * @response 409 - Conflict (duplicate name/serial number)
   */
  @Post()
  @HttpCode(HttpStatus.CREATED)
  async create(
    @Body() createDto: any,
  ) {
    this.logger.log(`POST /robotic-arms - Creating robotic arm: ${createDto.name}`);
    
    // Check if servo motors are included in the request
    if (createDto.servoMotors && Array.isArray(createDto.servoMotors) && createDto.servoMotors.length > 0) {
      // Use the extended method that creates robotic arm with servo motors
      this.logger.log(`Creating robotic arm with ${createDto.servoMotors.length} servo motors`);
      const roboticArm = await this.roboticArmService.createWithServoMotors(createDto);
      return {
        success: true,
        data: roboticArm,
      };
    } else {
      // Use the basic method that creates only the robotic arm
      const roboticArm = await this.roboticArmService.create(createDto as CreateRoboticArmDto);
      return {
        success: true,
        data: roboticArm,
      };
    }
  }

  /**
   * Get all robotic arms with optional filtering
   * GET /robotic-arms?status=ONLINE&location=Floor1
   * 
   * @param status - Optional filter by operational status
   * @param location - Optional filter by location (case-insensitive partial match)
   * @returns Array of robotic arm entities
   * @response 200 - Successfully retrieved
   */
  @Get()
  @HttpCode(HttpStatus.OK)
  async findAll(
    @Query('status') status?: string,
    @Query('location') location?: string,
  ) {
    this.logger.log(
      `GET /robotic-arms - Filters: status=${status}, location=${location}`,
    );
    const roboticArms = await this.roboticArmService.findAll(status, location);
    return {
      success: true,
      data: roboticArms,
    };
  }

  /**
   * Get a specific robotic arm by ID
   * GET /robotic-arms/:id
   * 
   * @param id - Unique identifier of the robotic arm
   * @returns The robotic arm entity
   * @response 200 - Successfully retrieved
   * @response 404 - Robotic arm not found
   */
  @Get(':id')
  @HttpCode(HttpStatus.OK)
  async findOne(@Param('id') id: string) {
    this.logger.log(`GET /robotic-arms/${id}`);
    const roboticArm = await this.roboticArmService.findOne(id);
    return {
      success: true,
      data: roboticArm,
    };
  }

  /**
   * Update an existing robotic arm
   * PATCH /robotic-arms/:id
   * 
   * @param id - Unique identifier of the robotic arm
   * @param updateDto - Validated DTO containing fields to update
   * @returns The updated robotic arm entity
   * @response 200 - Successfully updated
   * @response 400 - Validation error
   * @response 404 - Robotic arm not found
   * @response 409 - Conflict (duplicate name/serial number)
   */
  @Patch(':id')
  @HttpCode(HttpStatus.OK)
  async update(
    @Param('id') id: string,
    @Body() updateDto: UpdateRoboticArmDto,
  ) {
    this.logger.log(`PATCH /robotic-arms/${id}`);
    const roboticArm = await this.roboticArmService.update(id, updateDto);
    return {
      success: true,
      data: roboticArm,
    };
  }

  /**
   * Get robotic arms by operational status
   * GET /robotic-arms/status/:status
   * 
   * @param status - The operational status (ONLINE, OFFLINE, MAINTENANCE, ERROR)
   * @returns Array of robotic arm entities with the specified status
   * @response 200 - Successfully retrieved
   */
  @Get('status/:status')
  @HttpCode(HttpStatus.OK)
  async findByStatus(@Param('status') status: string) {
    this.logger.log(`GET /robotic-arms/status/${status}`);
    const roboticArms = await this.roboticArmService.findByStatus(status);
    return {
      success: true,
      data: roboticArms,
    };
  }

  /**
   * Get robotic arms by location
   * GET /robotic-arms/location/:location
   * 
   * @param location - The location to search for
   * @returns Array of robotic arm entities at the specified location
   * @response 200 - Successfully retrieved
   */
  @Get('location/:location')
  @HttpCode(HttpStatus.OK)
  async findByLocation(
    @Param('location') location: string,
  ) {
    this.logger.log(`GET /robotic-arms/location/${location}`);
    const roboticArms = await this.roboticArmService.findByLocation(location);
    return {
      success: true,
      data: roboticArms,
    };
  }

  /**
   * Delete a robotic arm by ID
   * DELETE /robotic-arms/:id
   * 
   * @param id - Unique identifier of the robotic arm
   * @returns Success message
   * @response 200 - Successfully deleted
   * @response 404 - Robotic arm not found
   */
  @Delete(':id')
  @HttpCode(HttpStatus.OK)
  async remove(@Param('id') id: string) {
    this.logger.log(`DELETE /robotic-arms/${id}`);
    await this.roboticArmService.remove(id);
    return {
      success: true,
      message: 'Robotic arm deleted successfully',
    };
  }
}
