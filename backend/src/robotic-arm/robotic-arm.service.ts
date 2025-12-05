import {
  Injectable,
  NotFoundException,
  ConflictException,
  BadRequestException,
  Logger,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateRoboticArmDto } from './dto/create-robotic-arm.dto';
import { UpdateRoboticArmDto } from './dto/update-robotic-arm.dto';
import { RoboticArmEntity } from './entities/robotic-arm.entity';
import { Prisma } from '@prisma/client';

/**
 * Service layer implementing business logic for Robotic Arm operations
 * Follows Repository pattern with PrismaService as data access layer
 */
@Injectable()
export class RoboticArmService {
  private readonly logger = new Logger(RoboticArmService.name);

  constructor(private readonly prisma: PrismaService) {}

  /**
   * Create a new robotic arm
   * @param createDto - Data transfer object containing robotic arm details
   * @returns The created robotic arm entity
   * @throws ConflictException if name or serial number already exists
   */
  async create(createDto: CreateRoboticArmDto): Promise<RoboticArmEntity> {
    try {
      this.logger.log(`Creating new robotic arm: ${createDto.name}`);

      const roboticArm = await this.prisma.roboticArm.create({
        data: {
          name: createDto.name,
          model: createDto.model,
          manufacturer: createDto.manufacturer,
          serialNumber: createDto.serialNumber,
          status: createDto.status || 'OFFLINE',
          installationDate: new Date(createDto.installationDate),
          lastMaintenanceAt: createDto.lastMaintenanceAt
            ? new Date(createDto.lastMaintenanceAt)
            : null,
          operationalHours: createDto.operationalHours || 0,
          maxReach: createDto.maxReach,
          payload: createDto.payload,
          repeatability: createDto.repeatability,
          ipRating: createDto.ipRating || null,
          voltage: createDto.voltage,
          powerConsumption: createDto.powerConsumption,
          location: createDto.location,
          description: createDto.description || null,
        },
      });

      this.logger.log(`Successfully created robotic arm with ID: ${roboticArm.id}`);
      return new RoboticArmEntity(roboticArm);
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError) {
        // P2002: Unique constraint violation
        if (error.code === 'P2002') {
          const field = (error.meta?.target as string[])?.[0] || 'field';
          throw new ConflictException(
            `A robotic arm with this ${field} already exists`,
          );
        }
      }
      this.logger.error(`Failed to create robotic arm: ${error.message}`);
      throw error;
    }
  }

  /**
   * Create a new robotic arm with nested servo motors
   * @param createDto - Data transfer object containing robotic arm details and servo motors
   * @returns The created robotic arm entity with associated servo motors
   * @throws ConflictException if name or serial number already exists
   * @throws BadRequestException if servo motor validation fails
   */
  async createWithServoMotors(createDto: any): Promise<RoboticArmEntity> {
    try {
      this.logger.log(`Creating new robotic arm with servo motors: ${createDto.name}`);

      // Extract servo motors from the DTO
      const { servoMotors, ...roboticArmData } = createDto;

      // Validate that joint positions are unique if servo motors are provided
      if (servoMotors && servoMotors.length > 0) {
        const jointPositions = servoMotors.map((motor: any) => motor.jointPosition);
        const uniqueJointPositions = new Set(jointPositions);
        
        if (jointPositions.length !== uniqueJointPositions.size) {
          throw new BadRequestException('Duplicate joint positions are not allowed. Each servo motor must have a unique joint position.');
        }
      }

      // Create robotic arm with nested servo motors in a single transaction
      const roboticArm = await this.prisma.roboticArm.create({
        data: {
          name: roboticArmData.name,
          model: roboticArmData.model,
          manufacturer: roboticArmData.manufacturer,
          serialNumber: roboticArmData.serialNumber,
          status: roboticArmData.status || 'OFFLINE',
          installationDate: new Date(roboticArmData.installationDate),
          lastMaintenanceAt: roboticArmData.lastMaintenanceAt
            ? new Date(roboticArmData.lastMaintenanceAt)
            : null,
          operationalHours: roboticArmData.operationalHours || 0,
          maxReach: roboticArmData.maxReach,
          payload: roboticArmData.payload,
          repeatability: roboticArmData.repeatability,
          ipRating: roboticArmData.ipRating || null,
          voltage: roboticArmData.voltage,
          powerConsumption: roboticArmData.powerConsumption,
          location: roboticArmData.location,
          description: roboticArmData.description || null,
          servoMotors: servoMotors && servoMotors.length > 0 ? {
            create: servoMotors.map((motor: any) => ({
              motorId: motor.motorId,
              motorName: motor.motorName,
              jointPosition: motor.jointPosition,
              model: motor.model,
              manufacturer: motor.manufacturer || null,
              maxTorque: motor.maxTorque || null,
              maxSpeed: motor.maxSpeed || null,
              ratedVoltage: motor.ratedVoltage || null,
              ratedCurrent: motor.ratedCurrent || null,
              encoderResolution: motor.encoderResolution || null,
              gearRatio: motor.gearRatio || null,
              serialNumber: motor.serialNumber || null,
              notes: motor.notes || null,
            })),
          } : undefined,
        },
        include: {
          servoMotors: true,
        },
      });

      this.logger.log(`Successfully created robotic arm with ID: ${roboticArm.id} and ${servoMotors?.length || 0} servo motors`);
      return new RoboticArmEntity(roboticArm);
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError) {
        // P2002: Unique constraint violation
        if (error.code === 'P2002') {
          const field = (error.meta?.target as string[])?.[0] || 'field';
          throw new ConflictException(
            `A robotic arm or servo motor with this ${field} already exists`,
          );
        }
      }
      this.logger.error(`Failed to create robotic arm with servo motors: ${error.message}`);
      throw error;
    }
  }

  /**
   * Retrieve all robotic arms with optional filtering
   * @param status - Optional filter by operational status
   * @param location - Optional filter by location
   * @returns Array of robotic arm entities
   */
  async findAll(
    status?: string,
    location?: string,
  ): Promise<RoboticArmEntity[]> {
    this.logger.log('Fetching all robotic arms');

    const where: Prisma.RoboticArmWhereInput = {};

    if (status) {
      where.status = status as any;
    }

    if (location) {
      where.location = {
        contains: location,
        mode: 'insensitive',
      };
    }

    const roboticArms = await this.prisma.roboticArm.findMany({
      where,
      orderBy: {
        createdAt: 'desc',
      },
    });

    return roboticArms.map((arm) => new RoboticArmEntity(arm));
  }

  /**
   * Retrieve a single robotic arm by ID
   * @param id - Unique identifier of the robotic arm
   * @returns The robotic arm entity
   * @throws NotFoundException if robotic arm not found
   */
  async findOne(id: string): Promise<RoboticArmEntity> {
    this.logger.log(`Fetching robotic arm with ID: ${id}`);

    const roboticArm = await this.prisma.roboticArm.findUnique({
      where: { id },
    });

    if (!roboticArm) {
      throw new NotFoundException(`Robotic arm with ID ${id} not found`);
    }

    return new RoboticArmEntity(roboticArm);
  }

  /**
   * Update an existing robotic arm
   * @param id - Unique identifier of the robotic arm
   * @param updateDto - Data transfer object containing fields to update
   * @returns The updated robotic arm entity
   * @throws NotFoundException if robotic arm not found
   * @throws ConflictException if updated name or serial number conflicts
   */
  async update(
    id: string,
    updateDto: UpdateRoboticArmDto,
  ): Promise<RoboticArmEntity> {
    try {
      this.logger.log(`Updating robotic arm with ID: ${id}`);

      // Verify existence first
      await this.findOne(id);

      const updateData: Prisma.RoboticArmUpdateInput = {};

      // Map DTO fields to Prisma input
      if (updateDto.name !== undefined) updateData.name = updateDto.name;
      if (updateDto.model !== undefined) updateData.model = updateDto.model;
      if (updateDto.manufacturer !== undefined)
        updateData.manufacturer = updateDto.manufacturer;
      if (updateDto.serialNumber !== undefined)
        updateData.serialNumber = updateDto.serialNumber;
      if (updateDto.status !== undefined) updateData.status = updateDto.status;
      if (updateDto.installationDate !== undefined)
        updateData.installationDate = new Date(updateDto.installationDate);
      if (updateDto.lastMaintenanceAt !== undefined)
        updateData.lastMaintenanceAt = updateDto.lastMaintenanceAt
          ? new Date(updateDto.lastMaintenanceAt)
          : null;
      if (updateDto.operationalHours !== undefined)
        updateData.operationalHours = updateDto.operationalHours;
      if (updateDto.maxReach !== undefined)
        updateData.maxReach = updateDto.maxReach;
      if (updateDto.payload !== undefined)
        updateData.payload = updateDto.payload;
      if (updateDto.repeatability !== undefined)
        updateData.repeatability = updateDto.repeatability;
      if (updateDto.ipRating !== undefined)
        updateData.ipRating = updateDto.ipRating;
      if (updateDto.voltage !== undefined)
        updateData.voltage = updateDto.voltage;
      if (updateDto.powerConsumption !== undefined)
        updateData.powerConsumption = updateDto.powerConsumption;
      if (updateDto.location !== undefined)
        updateData.location = updateDto.location;
      if (updateDto.description !== undefined)
        updateData.description = updateDto.description;

      const roboticArm = await this.prisma.roboticArm.update({
        where: { id },
        data: updateData,
      });

      this.logger.log(`Successfully updated robotic arm with ID: ${id}`);
      return new RoboticArmEntity(roboticArm);
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError) {
        if (error.code === 'P2002') {
          const field = (error.meta?.target as string[])?.[0] || 'field';
          throw new ConflictException(
            `A robotic arm with this ${field} already exists`,
          );
        }
        if (error.code === 'P2025') {
          throw new NotFoundException(`Robotic arm with ID ${id} not found`);
        }
      }
      this.logger.error(`Failed to update robotic arm: ${error.message}`);
      throw error;
    }
  }

  /**
   * Get robotic arms by operational status
   * @param status - The operational status to filter by
   * @returns Array of robotic arm entities with the specified status
   */
  async findByStatus(status: string): Promise<RoboticArmEntity[]> {
    this.logger.log(`Fetching robotic arms with status: ${status}`);

    const roboticArms = await this.prisma.roboticArm.findMany({
      where: { status: status as any },
      orderBy: {
        name: 'asc',
      },
    });

    return roboticArms.map((arm) => new RoboticArmEntity(arm));
  }

  /**
   * Get robotic arms by location
   * @param location - The location to filter by (case-insensitive partial match)
   * @returns Array of robotic arm entities at the specified location
   */
  async findByLocation(location: string): Promise<RoboticArmEntity[]> {
    this.logger.log(`Fetching robotic arms at location: ${location}`);

    const roboticArms = await this.prisma.roboticArm.findMany({
      where: {
        location: {
          contains: location,
          mode: 'insensitive',
        },
      },
      orderBy: {
        name: 'asc',
      },
    });

    return roboticArms.map((arm) => new RoboticArmEntity(arm));
  }

  /**
   * Delete a robotic arm by ID
   * @param id - Unique identifier of the robotic arm
   * @throws NotFoundException if robotic arm not found
   */
  async remove(id: string): Promise<void> {
    this.logger.log(`Deleting robotic arm with ID: ${id}`);

    try {
      await this.prisma.roboticArm.delete({
        where: { id },
      });

      this.logger.log(`Successfully deleted robotic arm with ID: ${id}`);
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError) {
        if (error.code === 'P2025') {
          throw new NotFoundException(`Robotic arm with ID ${id} not found`);
        }
      }
      this.logger.error(`Failed to delete robotic arm: ${error.message}`);
      throw error;
    }
  }
}
