import {
  Injectable,
  NotFoundException,
  BadRequestException,
  Logger,
  Inject,
  forwardRef,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateTelemetryDataDto } from './dto/create-telemetry-data.dto';
import { TelemetryDataEntity } from './entities/telemetry-data.entity';
import { CarbonFootprintService } from '../carbon-footprint/carbon-footprint.service';
import { Prisma } from '@prisma/client';

/**
 * Service for managing telemetry data
 * Handles sensor readings from servo motors
 */
@Injectable()
export class TelemetryService {
  private readonly logger = new Logger(TelemetryService.name);

  constructor(
    private readonly prisma: PrismaService,
    @Inject(forwardRef(() => CarbonFootprintService))
    private readonly carbonFootprintService: CarbonFootprintService,
  ) {}

  /**
   * Create new telemetry data record
   */
  async create(
    createTelemetryDataDto: CreateTelemetryDataDto,
  ): Promise<TelemetryDataEntity> {
    try {
      // Verify servo motor exists
      const servoMotor = await this.prisma.servoMotor.findUnique({
        where: { id: createTelemetryDataDto.servoMotorId },
      });

      if (!servoMotor) {
        throw new NotFoundException(
          `Servo motor with ID ${createTelemetryDataDto.servoMotorId} not found`,
        );
      }

      const telemetryData = await this.prisma.telemetryData.create({
        data: createTelemetryDataDto,
      });

      // Asynchronously update carbon footprint (don't await to avoid blocking)
      this.updateCarbonFootprintAsync(createTelemetryDataDto.servoMotorId, [telemetryData]);

      this.logger.log(
        `Created telemetry data for servo motor: ${createTelemetryDataDto.servoMotorId}`,
      );
      return telemetryData;
    } catch (error) {
      if (error instanceof NotFoundException) {
        throw error;
      }

      this.logger.error('Error creating telemetry data', error);
      throw new BadRequestException('Failed to create telemetry data');
    }
  }

  /**
   * Get telemetry data for a servo motor
   * @param servoMotorId - Servo motor ID
   * @param limit - Number of records to return (default: 100)
   * @param startDate - Optional start date filter
   * @param endDate - Optional end date filter
   */
  async findByServoMotor(
    servoMotorId: string,
    limit = 100,
    startDate?: Date,
    endDate?: Date,
  ): Promise<TelemetryDataEntity[]> {
    try {
      const where: Prisma.TelemetryDataWhereInput = {
        servoMotorId,
      };

      if (startDate || endDate) {
        where.timestamp = {};
        if (startDate) where.timestamp.gte = startDate;
        if (endDate) where.timestamp.lte = endDate;
      }

      return await this.prisma.telemetryData.findMany({
        where,
        orderBy: { timestamp: 'desc' },
        take: limit,
        include: {
          servoMotor: {
            select: {
              motorId: true,
              motorName: true,
              jointPosition: true,
            },
          },
        },
      });
    } catch (error) {
      this.logger.error(
        `Error fetching telemetry data for servo motor ${servoMotorId}`,
        error,
      );
      throw new BadRequestException('Failed to fetch telemetry data');
    }
  }

  /**
   * Get latest telemetry data for a servo motor
   */
  async findLatest(servoMotorId: string): Promise<TelemetryDataEntity | null> {
    try {
      const servoMotor = await this.prisma.servoMotor.findUnique({
        where: { id: servoMotorId },
      });

      if (!servoMotor) {
        throw new NotFoundException(
          `Servo motor with ID ${servoMotorId} not found`,
        );
      }

      return await this.prisma.telemetryData.findFirst({
        where: { servoMotorId },
        orderBy: { timestamp: 'desc' },
        include: {
          servoMotor: {
            select: {
              motorId: true,
              motorName: true,
              jointPosition: true,
            },
          },
        },
      });
    } catch (error) {
      if (error instanceof NotFoundException) {
        throw error;
      }

      this.logger.error(
        `Error fetching latest telemetry for servo motor ${servoMotorId}`,
        error,
      );
      throw new BadRequestException('Failed to fetch latest telemetry data');
    }
  }

  /**
   * Get telemetry statistics for a servo motor
   */
  async getStatistics(
    servoMotorId: string,
    hours = 24,
  ): Promise<{
    avgSpeed: number;
    avgVibration: number;
    avgTemperature: number;
    maxSpeed: number;
    maxVibration: number;
    maxTemperature: number;
    minSpeed: number;
    minVibration: number;
    minTemperature: number;
    dataPointCount: number;
  }> {
    try {
      const startDate = new Date();
      startDate.setHours(startDate.getHours() - hours);

      const stats = await this.prisma.telemetryData.aggregate({
        where: {
          servoMotorId,
          timestamp: {
            gte: startDate,
          },
        },
        _avg: {
          speed: true,
          vibration: true,
          temperature: true,
        },
        _max: {
          speed: true,
          vibration: true,
          temperature: true,
        },
        _min: {
          speed: true,
          vibration: true,
          temperature: true,
        },
        _count: true,
      });

      return {
        avgSpeed: stats._avg.speed || 0,
        avgVibration: stats._avg.vibration || 0,
        avgTemperature: stats._avg.temperature || 0,
        maxSpeed: stats._max.speed || 0,
        maxVibration: stats._max.vibration || 0,
        maxTemperature: stats._max.temperature || 0,
        minSpeed: stats._min.speed || 0,
        minVibration: stats._min.vibration || 0,
        minTemperature: stats._min.temperature || 0,
        dataPointCount: stats._count,
      };
    } catch (error) {
      this.logger.error(
        `Error calculating statistics for servo motor ${servoMotorId}`,
        error,
      );
      throw new BadRequestException('Failed to calculate telemetry statistics');
    }
  }

  /**
   * Delete old telemetry data (cleanup)
   * @param daysToKeep - Number of days to keep (default: 90)
   */
  async deleteOldData(daysToKeep = 90): Promise<number> {
    try {
      const cutoffDate = new Date();
      cutoffDate.setDate(cutoffDate.getDate() - daysToKeep);

      const result = await this.prisma.telemetryData.deleteMany({
        where: {
          timestamp: {
            lt: cutoffDate,
          },
        },
      });

      this.logger.log(
        `Deleted ${result.count} telemetry records older than ${daysToKeep} days`,
      );
      return result.count;
    } catch (error) {
      this.logger.error('Error deleting old telemetry data', error);
      throw new BadRequestException('Failed to delete old telemetry data');
    }
  }

  /**
   * Batch create telemetry data (for bulk imports)
   */
  async createBatch(
    data: CreateTelemetryDataDto[],
  ): Promise<{ count: number }> {
    try {
      const result = await this.prisma.telemetryData.createMany({
        data,
        skipDuplicates: true,
      });

      // Update carbon footprint for affected servo motors
      const servoMotorIds = [...new Set(data.map(d => d.servoMotorId))];
      for (const servoMotorId of servoMotorIds) {
        const servoData = data.filter(d => d.servoMotorId === servoMotorId);
        // Convert DTOs to entities for carbon footprint calculation
        const telemetryEntities = servoData.map(dto => ({
          ...dto,
          id: '', // ID will be generated by database
          createdAt: new Date(),
        }));
        this.updateCarbonFootprintAsync(servoMotorId, telemetryEntities);
      }

      this.logger.log(`Created ${result.count} telemetry records in batch`);
      return result;
    } catch (error) {
      this.logger.error('Error creating batch telemetry data', error);
      throw new BadRequestException('Failed to create batch telemetry data');
    }
  }

  /**
   * Asynchronously update carbon footprint for a servo motor
   * This runs in the background to avoid blocking telemetry data creation
   */
  private async updateCarbonFootprintAsync(
    servoMotorId: string,
    newTelemetryData: any[],
  ): Promise<void> {
    try {
      await this.carbonFootprintService.updateCarbonFootprintFromTelemetry(
        servoMotorId,
        newTelemetryData,
      );
    } catch (error) {
      // Log error but don't throw to avoid disrupting telemetry data creation
      this.logger.error(
        `Failed to update carbon footprint for servo ${servoMotorId}:`,
        error,
      );
    }
  }

  /**
   * Create telemetry data and return with carbon footprint calculation
   */
  async createWithCarbonFootprint(
    createTelemetryDataDto: CreateTelemetryDataDto,
  ): Promise<{ telemetryData: TelemetryDataEntity; carbonFootprint?: any }> {
    const telemetryData = await this.create(createTelemetryDataDto);
    
    try {
      const carbonFootprint = await this.carbonFootprintService.updateCarbonFootprintFromTelemetry(
        createTelemetryDataDto.servoMotorId,
        [telemetryData],
      );
      
      return { telemetryData, carbonFootprint };
    } catch (error) {
      this.logger.error(
        `Failed to calculate carbon footprint for servo ${createTelemetryDataDto.servoMotorId}:`,
        error,
      );
      return { telemetryData };
    }
  }
}
