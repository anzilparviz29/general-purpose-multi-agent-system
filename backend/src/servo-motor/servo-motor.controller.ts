import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Delete,
  Query,
  HttpCode,
  HttpStatus,
  UseGuards,
  Logger,
  ValidationPipe,
  UsePipes,
} from '@nestjs/common';
import { ServoMotorService } from './servo-motor.service';
import { CreateServoMotorDto } from './dto/create-servo-motor.dto';
import { UpdateServoMotorDto } from './dto/update-servo-motor.dto';

/**
 * Controller for servo motor endpoints
 * Implements RESTful API with proper validation and error handling
 * All routes are prefixed with /servo-motors
 */
@Controller('servo-motors')
@UsePipes(new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, transform: true }))
export class ServoMotorController {
  private readonly logger = new Logger(ServoMotorController.name);

  constructor(private readonly servoMotorService: ServoMotorService) {}

  /**
   * Create a new servo motor
   * POST /servo-motors
   */
  @Post()
  @HttpCode(HttpStatus.CREATED)
  async create(@Body() createServoMotorDto: CreateServoMotorDto) {
    this.logger.log(`Creating servo motor: ${createServoMotorDto.motorId}`);
    const servoMotor = await this.servoMotorService.create(createServoMotorDto);
    return {
      success: true,
      data: servoMotor,
      message: 'Servo motor created successfully',
    };
  }

  /**
   * Get all servo motors with optional filtering
   * GET /servo-motors?roboticArmId=xxx
   */
  @Get()
  async findAll(@Query('roboticArmId') roboticArmId?: string) {
    this.logger.log(
      `Fetching servo motors${roboticArmId ? ` for robotic arm ${roboticArmId}` : ''}`,
    );
    const servoMotors = await this.servoMotorService.findAll(roboticArmId);
    return {
      success: true,
      data: servoMotors,
      count: servoMotors.length,
    };
  }

  /**
   * Get servo motor by ID
   * GET /servo-motors/:id
   */
  @Get(':id')
  async findOne(@Param('id') id: string) {
    this.logger.log(`Fetching servo motor: ${id}`);
    const servoMotor = await this.servoMotorService.findOne(id);
    return {
      success: true,
      data: servoMotor,
    };
  }

  /**
   * Get servo motors by robotic arm ID
   * GET /servo-motors/robotic-arm/:roboticArmId
   */
  @Get('robotic-arm/:roboticArmId')
  async findByRoboticArm(@Param('roboticArmId') roboticArmId: string) {
    this.logger.log(`Fetching servo motors for robotic arm: ${roboticArmId}`);
    const servoMotors =
      await this.servoMotorService.findByRoboticArm(roboticArmId);
    return {
      success: true,
      data: servoMotors,
      count: servoMotors.length,
    };
  }

  /**
   * Get servo motor by motor ID
   * GET /servo-motors/motor/:motorId
   */
  @Get('motor/:motorId')
  async findByMotorId(@Param('motorId') motorId: string) {
    this.logger.log(`Fetching servo motor by motor ID: ${motorId}`);
    const servoMotor = await this.servoMotorService.findByMotorId(motorId);
    return {
      success: true,
      data: servoMotor,
    };
  }

  /**
   * Update servo motor
   * PATCH /servo-motors/:id
   */
  @Patch(':id')
  async update(
    @Param('id') id: string,
    @Body() updateServoMotorDto: UpdateServoMotorDto,
  ) {
    this.logger.log(`Updating servo motor: ${id}`);
    const servoMotor = await this.servoMotorService.update(
      id,
      updateServoMotorDto,
    );
    return {
      success: true,
      data: servoMotor,
      message: 'Servo motor updated successfully',
    };
  }

  /**
   * Delete servo motor
   * DELETE /servo-motors/:id
   */
  @Delete(':id')
  @HttpCode(HttpStatus.OK)
  async remove(@Param('id') id: string) {
    this.logger.log(`Deleting servo motor: ${id}`);
    await this.servoMotorService.remove(id);
    return {
      success: true,
      message: 'Servo motor deleted successfully',
    };
  }
}
