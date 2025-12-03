import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Query,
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
   * Create a new robotic arm
   * POST /robotic-arms
   * 
   * @param createDto - Validated DTO containing robotic arm details
   * @returns The created robotic arm entity
   * @response 201 - Successfully created
   * @response 400 - Validation error
   * @response 409 - Conflict (duplicate name/serial number)
   */
  @Post()
  @HttpCode(HttpStatus.CREATED)
  async create(
    @Body() createDto: CreateRoboticArmDto,
  ): Promise<RoboticArmEntity> {
    this.logger.log(`POST /robotic-arms - Creating robotic arm: ${createDto.name}`);
    return this.roboticArmService.create(createDto);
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
  ): Promise<RoboticArmEntity[]> {
    this.logger.log(
      `GET /robotic-arms - Filters: status=${status}, location=${location}`,
    );
    return this.roboticArmService.findAll(status, location);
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
  async findOne(@Param('id') id: string): Promise<RoboticArmEntity> {
    this.logger.log(`GET /robotic-arms/${id}`);
    return this.roboticArmService.findOne(id);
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
  ): Promise<RoboticArmEntity> {
    this.logger.log(`PATCH /robotic-arms/${id}`);
    return this.roboticArmService.update(id, updateDto);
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
  async findByStatus(@Param('status') status: string): Promise<RoboticArmEntity[]> {
    this.logger.log(`GET /robotic-arms/status/${status}`);
    return this.roboticArmService.findByStatus(status);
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
  ): Promise<RoboticArmEntity[]> {
    this.logger.log(`GET /robotic-arms/location/${location}`);
    return this.roboticArmService.findByLocation(location);
  }
}
