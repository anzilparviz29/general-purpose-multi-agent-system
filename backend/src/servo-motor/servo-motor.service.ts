import {
  Injectable,
  NotFoundException,
  ConflictException,
  BadRequestException,
  Logger,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateServoMotorDto } from './dto/create-servo-motor.dto';
import { UpdateServoMotorDto } from './dto/update-servo-motor.dto';
import { ServoMotorEntity } from './entities/servo-motor.entity';
import { Prisma } from '@prisma/client';

/**
 * Service for managing servo motors
 * Implements CRUD operations with proper error handling and validation
 */
@Injectable()
export class ServoMotorService {
  private readonly logger = new Logger(ServoMotorService.name);

  constructor(private readonly prisma: PrismaService) {}

  /**
   * Create a new servo motor
   * Validates uniqueness constraints and robotic arm existence
   */
  async create(
    createServoMotorDto: CreateServoMotorDto,
  ): Promise<ServoMotorEntity> {
    try {
      // Verify robotic arm exists
      const roboticArm = await this.prisma.roboticArm.findUnique({
        where: { id: createServoMotorDto.roboticArmId },
      });

      if (!roboticArm) {
        throw new NotFoundException(
          `Robotic arm with ID ${createServoMotorDto.roboticArmId} not found`,
        );
      }

      // Check if motor ID already exists
      const existingMotor = await this.prisma.servoMotor.findUnique({
        where: { motorId: createServoMotorDto.motorId },
      });

      if (existingMotor) {
        throw new ConflictException(
          `Servo motor with ID ${createServoMotorDto.motorId} already exists`,
        );
      }

      // Check if joint position is already occupied for this arm
      const existingJoint = await this.prisma.servoMotor.findFirst({
        where: {
          roboticArmId: createServoMotorDto.roboticArmId,
          jointPosition: createServoMotorDto.jointPosition,
        },
      });

      if (existingJoint) {
        throw new ConflictException(
          `Joint position ${createServoMotorDto.jointPosition} is already occupied on robotic arm ${createServoMotorDto.roboticArmId}`,
        );
      }

      // Create servo motor
      const servoMotor = await this.prisma.servoMotor.create({
        data: {
          ...createServoMotorDto,
          installationDate: createServoMotorDto.installationDate
            ? new Date(createServoMotorDto.installationDate)
            : null,
        },
      });

      this.logger.log(`Created servo motor: ${servoMotor.motorId}`);
      return servoMotor;
    } catch (error) {
      if (
        error instanceof NotFoundException ||
        error instanceof ConflictException
      ) {
        throw error;
      }

      if (error instanceof Prisma.PrismaClientKnownRequestError) {
        if (error.code === 'P2002') {
          throw new ConflictException(
            'A servo motor with this Motor ID or Joint Position already exists',
          );
        }
        if (error.code === 'P2003') {
          throw new BadRequestException('Invalid robotic arm ID');
        }
      }

      this.logger.error('Error creating servo motor', error);
      throw new BadRequestException('Failed to create servo motor');
    }
  }

  /**
   * Get all servo motors with optional filtering
   */
  async findAll(roboticArmId?: string): Promise<ServoMotorEntity[]> {
    try {
      const where: Prisma.ServoMotorWhereInput = roboticArmId
        ? { roboticArmId }
        : {};

      return await this.prisma.servoMotor.findMany({
        where,
        include: {
          roboticArm: {
            select: {
              id: true,
              name: true,
              model: true,
            },
          },
        },
        orderBy: [{ roboticArmId: 'asc' }, { jointPosition: 'asc' }],
      });
    } catch (error) {
      this.logger.error('Error fetching servo motors', error);
      throw new BadRequestException('Failed to fetch servo motors');
    }
  }

  /**
   * Get servo motor by ID
   */
  async findOne(id: string): Promise<ServoMotorEntity> {
    try {
      const servoMotor = await this.prisma.servoMotor.findUnique({
        where: { id },
        include: {
          roboticArm: {
            select: {
              id: true,
              name: true,
              model: true,
              manufacturer: true,
            },
          },
        },
      });

      if (!servoMotor) {
        throw new NotFoundException(`Servo motor with ID ${id} not found`);
      }

      return servoMotor;
    } catch (error) {
      if (error instanceof NotFoundException) {
        throw error;
      }
      this.logger.error(`Error fetching servo motor ${id}`, error);
      throw new BadRequestException('Failed to fetch servo motor');
    }
  }

  /**
   * Update servo motor
   */
  async update(
    id: string,
    updateServoMotorDto: UpdateServoMotorDto,
  ): Promise<ServoMotorEntity> {
    try {
      // Check if servo motor exists
      await this.findOne(id);

      // If updating motorId, check uniqueness
      if (updateServoMotorDto.motorId) {
        const existing = await this.prisma.servoMotor.findFirst({
          where: {
            motorId: updateServoMotorDto.motorId,
            NOT: { id },
          },
        });

        if (existing) {
          throw new ConflictException(
            `Servo motor with ID ${updateServoMotorDto.motorId} already exists`,
          );
        }
      }

      // If updating joint position or robotic arm, check uniqueness
      if (
        updateServoMotorDto.jointPosition ||
        updateServoMotorDto.roboticArmId
      ) {
        const currentMotor = await this.prisma.servoMotor.findUnique({
          where: { id },
        });

        if (currentMotor) {
          const existingJoint = await this.prisma.servoMotor.findFirst({
            where: {
              roboticArmId:
                updateServoMotorDto.roboticArmId || currentMotor.roboticArmId,
              jointPosition:
                updateServoMotorDto.jointPosition || currentMotor.jointPosition,
              NOT: { id },
            },
          });

          if (existingJoint) {
            throw new ConflictException(
              `Joint position is already occupied on this robotic arm`,
            );
          }
        }
      }

      const servoMotor = await this.prisma.servoMotor.update({
        where: { id },
        data: {
          ...updateServoMotorDto,
          installationDate: updateServoMotorDto.installationDate
            ? new Date(updateServoMotorDto.installationDate)
            : undefined,
        },
      });

      this.logger.log(`Updated servo motor: ${servoMotor.motorId}`);
      return servoMotor;
    } catch (error) {
      if (
        error instanceof NotFoundException ||
        error instanceof ConflictException
      ) {
        throw error;
      }

      if (error instanceof Prisma.PrismaClientKnownRequestError) {
        if (error.code === 'P2002') {
          throw new ConflictException('Duplicate motor ID or joint position');
        }
      }

      this.logger.error(`Error updating servo motor ${id}`, error);
      throw new BadRequestException('Failed to update servo motor');
    }
  }

  /**
   * Delete servo motor
   */
  async remove(id: string): Promise<void> {
    try {
      await this.findOne(id);

      await this.prisma.servoMotor.delete({
        where: { id },
      });

      this.logger.log(`Deleted servo motor with ID: ${id}`);
    } catch (error) {
      if (error instanceof NotFoundException) {
        throw error;
      }
      this.logger.error(`Error deleting servo motor ${id}`, error);
      throw new BadRequestException('Failed to delete servo motor');
    }
  }

  /**
   * Get servo motors by robotic arm ID
   */
  async findByRoboticArm(roboticArmId: string): Promise<ServoMotorEntity[]> {
    return this.findAll(roboticArmId);
  }

  /**
   * Get servo motor by motor ID
   */
  async findByMotorId(motorId: string): Promise<ServoMotorEntity> {
    try {
      const servoMotor = await this.prisma.servoMotor.findUnique({
        where: { motorId },
        include: {
          roboticArm: {
            select: {
              id: true,
              name: true,
              model: true,
            },
          },
        },
      });

      if (!servoMotor) {
        throw new NotFoundException(
          `Servo motor with Motor ID ${motorId} not found`,
        );
      }

      return servoMotor;
    } catch (error) {
      if (error instanceof NotFoundException) {
        throw error;
      }
      this.logger.error(`Error fetching servo motor ${motorId}`, error);
      throw new BadRequestException('Failed to fetch servo motor');
    }
  }
}
