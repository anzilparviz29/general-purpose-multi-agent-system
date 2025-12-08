import {
  Injectable,
  NotFoundException,
  ConflictException,
  BadRequestException,
  Logger,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateProductionLineDto } from './dto/create-production-line.dto';
import { UpdateProductionLineDto } from './dto/update-production-line.dto';
import { ProductionLine, Prisma } from '@prisma/client';

/**
 * Service for managing production lines
 * Implements CRUD operations with proper error handling and validation
 * Follows NestJS best practices for service layer implementation
 */
@Injectable()
export class ProductionLineService {
  private readonly logger = new Logger(ProductionLineService.name);

  constructor(private readonly prisma: PrismaService) {}

  /**
   * Create a new production line
   * @param createDto - Data transfer object containing production line details
   * @returns Created production line
   * @throws ConflictException if lineId already exists
   * @throws BadRequestException if validation fails
   */
  async create(createDto: CreateProductionLineDto): Promise<ProductionLine> {
    try {
      this.logger.log(`Creating production line with lineId: ${createDto.lineId}`);

      // Check if lineId already exists
      const existing = await this.prisma.productionLine.findUnique({
        where: { lineId: createDto.lineId },
      });

      if (existing) {
        throw new ConflictException(
          `Production line with ID ${createDto.lineId} already exists`,
        );
      }

      // Transform date strings to Date objects
      const data: Prisma.ProductionLineCreateInput = {
        ...createDto,
        commissionDate: createDto.commissionDate
          ? new Date(createDto.commissionDate)
          : undefined,
      };

      const productionLine = await this.prisma.productionLine.create({
        data,
      });

      this.logger.log(`Created production line: ${productionLine.id}`);
      return productionLine;
    } catch (error) {
      if (error instanceof ConflictException) {
        throw error;
      }
      this.logger.error(`Failed to create production line: ${error.message}`, error.stack);
      throw new BadRequestException(`Failed to create production line: ${error.message}`);
    }
  }

  /**
   * Retrieve all production lines
   * @returns Array of all production lines
   */
  async findAll(): Promise<ProductionLine[]> {
    try {
      this.logger.log('Retrieving all production lines');
      return await this.prisma.productionLine.findMany({
        include: {
          roboticArms: true,
        },
        orderBy: { createdAt: 'desc' },
      });
    } catch (error) {
      this.logger.error(`Failed to retrieve production lines: ${error.message}`, error.stack);
      throw new BadRequestException('Failed to retrieve production lines');
    }
  }

  /**
   * Retrieve a single production line by ID
   * @param id - Production line ID (CUID)
   * @returns Production line if found
   * @throws NotFoundException if production line doesn't exist
   */
  async findOne(id: string): Promise<ProductionLine> {
    try {
      this.logger.log(`Retrieving production line: ${id}`);
      const productionLine = await this.prisma.productionLine.findUnique({
        where: { id },
        include: {
          roboticArms: {
            orderBy: { sortOrder: 'asc' },
          },
        },
      });

      if (!productionLine) {
        throw new NotFoundException(`Production line with ID ${id} not found`);
      }

      return productionLine;
    } catch (error) {
      if (error instanceof NotFoundException) {
        throw error;
      }
      this.logger.error(`Failed to retrieve production line: ${error.message}`, error.stack);
      throw new BadRequestException(`Failed to retrieve production line: ${error.message}`);
    }
  }

  /**
   * Retrieve a production line by lineId
   * @param lineId - Production line identifier
   * @returns Production line if found
   * @throws NotFoundException if production line doesn't exist
   */
  async findByLineId(lineId: string): Promise<ProductionLine> {
    try {
      this.logger.log(`Retrieving production line by lineId: ${lineId}`);
      const productionLine = await this.prisma.productionLine.findUnique({
        where: { lineId },
        include: {
          roboticArms: true,
        },
      });

      if (!productionLine) {
        throw new NotFoundException(`Production line with lineId ${lineId} not found`);
      }

      return productionLine;
    } catch (error) {
      if (error instanceof NotFoundException) {
        throw error;
      }
      this.logger.error(`Failed to retrieve production line: ${error.message}`, error.stack);
      throw new BadRequestException(`Failed to retrieve production line: ${error.message}`);
    }
  }

  /**
   * Update an existing production line
   * @param id - Production line ID (CUID)
   * @param updateDto - Data transfer object containing updated fields
   * @returns Updated production line
   * @throws NotFoundException if production line doesn't exist
   * @throws ConflictException if lineId update conflicts with existing line
   */
  async update(id: string, updateDto: UpdateProductionLineDto): Promise<ProductionLine> {
    try {
      this.logger.log(`Updating production line: ${id}`);

      // Check if production line exists
      await this.findOne(id);

      // If lineId is being updated, check for conflicts
      if (updateDto.lineId) {
        const existing = await this.prisma.productionLine.findUnique({
          where: { lineId: updateDto.lineId },
        });

        if (existing && existing.id !== id) {
          throw new ConflictException(
            `Production line with ID ${updateDto.lineId} already exists`,
          );
        }
      }

      // Transform date strings to Date objects
      const data: Prisma.ProductionLineUpdateInput = {
        ...updateDto,
        commissionDate: updateDto.commissionDate
          ? new Date(updateDto.commissionDate)
          : undefined,
      };

      const productionLine = await this.prisma.productionLine.update({
        where: { id },
        data,
        include: {
          roboticArms: true,
        },
      });

      this.logger.log(`Updated production line: ${id}`);
      return productionLine;
    } catch (error) {
      if (error instanceof NotFoundException || error instanceof ConflictException) {
        throw error;
      }
      this.logger.error(`Failed to update production line: ${error.message}`, error.stack);
      throw new BadRequestException(`Failed to update production line: ${error.message}`);
    }
  }

  /**
   * Delete a production line
   * @param id - Production line ID (CUID)
   * @returns Deleted production line
   * @throws NotFoundException if production line doesn't exist
   */
  async remove(id: string): Promise<ProductionLine> {
    try {
      this.logger.log(`Deleting production line: ${id}`);

      // Check if production line exists
      await this.findOne(id);

      const productionLine = await this.prisma.productionLine.delete({
        where: { id },
      });

      this.logger.log(`Deleted production line: ${id}`);
      return productionLine;
    } catch (error) {
      if (error instanceof NotFoundException) {
        throw error;
      }
      this.logger.error(`Failed to delete production line: ${error.message}`, error.stack);
      throw new BadRequestException(`Failed to delete production line: ${error.message}`);
    }
  }

  /**
   * Get production lines by status
   * @param status - Line status to filter by
   * @returns Array of production lines with the specified status
   */
  async findByStatus(status: string): Promise<ProductionLine[]> {
    try {
      this.logger.log(`Retrieving production lines with status: ${status}`);
      return await this.prisma.productionLine.findMany({
        where: { status: status as any },
        orderBy: { lineName: 'asc' },
      });
    } catch (error) {
      this.logger.error(`Failed to retrieve production lines by status: ${error.message}`, error.stack);
      throw new BadRequestException('Failed to retrieve production lines');
    }
  }

  /**
   * Get production lines by type
   * @param lineType - Line type to filter by
   * @returns Array of production lines with the specified type
   */
  async findByType(lineType: string): Promise<ProductionLine[]> {
    try {
      this.logger.log(`Retrieving production lines with type: ${lineType}`);
      return await this.prisma.productionLine.findMany({
        where: { lineType },
        include: {
          roboticArms: true,
        },
        orderBy: { lineName: 'asc' },
      });
    } catch (error) {
      this.logger.error(`Failed to retrieve production lines by type: ${error.message}`, error.stack);
      throw new BadRequestException('Failed to retrieve production lines');
    }
  }

  /**
   * Assign robotic arms to a production line
   * @param productionLineId - Production line ID (CUID)
   * @param roboticArmIds - Array of robotic arm IDs to assign
   * @returns Updated production line with assigned robotic arms
   * @throws NotFoundException if production line or robotic arms don't exist
   */
  async assignRoboticArms(
    productionLineId: string,
    roboticArmIds: string[],
  ): Promise<ProductionLine> {
    try {
      this.logger.log(
        `Assigning ${roboticArmIds.length} robotic arms to production line: ${productionLineId}`,
      );

      // Check if production line exists and get current arm count
      const productionLine = await this.prisma.productionLine.findUnique({
        where: { id: productionLineId },
        include: {
          _count: {
            select: { roboticArms: true },
          },
        },
      });

      if (!productionLine) {
        throw new NotFoundException(
          `Production line with ID ${productionLineId} not found`,
        );
      }

      // Check station limit if numberOfStations is set
      if (productionLine.numberOfStations !== null) {
        const currentArmCount = productionLine._count.roboticArms;
        const newArmCount = currentArmCount + roboticArmIds.length;

        if (newArmCount > productionLine.numberOfStations) {
          throw new BadRequestException(
            `Cannot assign ${roboticArmIds.length} robotic arms. ` +
            `Production line has ${productionLine.numberOfStations} stations. ` +
            `Currently ${currentArmCount} arms assigned. ` +
            `Maximum ${productionLine.numberOfStations - currentArmCount} more arms can be added.`,
          );
        }
      }

      // Verify all robotic arms exist
      const roboticArms = await this.prisma.roboticArm.findMany({
        where: {
          id: { in: roboticArmIds },
        },
      });

      if (roboticArms.length !== roboticArmIds.length) {
        throw new NotFoundException('One or more robotic arms not found');
      }

      // Update robotic arms to assign them to the production line
      await this.prisma.roboticArm.updateMany({
        where: {
          id: { in: roboticArmIds },
        },
        data: {
          productionLineId,
        },
      });

      // Return updated production line with robotic arms
      const updatedLine = await this.findOne(productionLineId);
      this.logger.log(`Assigned robotic arms to production line: ${productionLineId}`);
      return updatedLine;
    } catch (error) {
      if (error instanceof NotFoundException) {
        throw error;
      }
      this.logger.error(
        `Failed to assign robotic arms: ${error.message}`,
        error.stack,
      );
      throw new BadRequestException(
        `Failed to assign robotic arms: ${error.message}`,
      );
    }
  }

  /**
   * Unassign robotic arms from a production line
   * @param productionLineId - Production line ID (CUID)
   * @param roboticArmIds - Array of robotic arm IDs to unassign
   * @returns Updated production line
   * @throws NotFoundException if production line doesn't exist
   */
  async unassignRoboticArms(
    productionLineId: string,
    roboticArmIds: string[],
  ): Promise<ProductionLine> {
    try {
      this.logger.log(
        `Unassigning ${roboticArmIds.length} robotic arms from production line: ${productionLineId}`,
      );

      // Check if production line exists
      await this.findOne(productionLineId);

      // Update robotic arms to remove production line assignment
      await this.prisma.roboticArm.updateMany({
        where: {
          id: { in: roboticArmIds },
          productionLineId,
        },
        data: {
          productionLineId: null,
        },
      });

      // Return updated production line
      const updatedLine = await this.findOne(productionLineId);
      this.logger.log(`Unassigned robotic arms from production line: ${productionLineId}`);
      return updatedLine;
    } catch (error) {
      if (error instanceof NotFoundException) {
        throw error;
      }
      this.logger.error(
        `Failed to unassign robotic arms: ${error.message}`,
        error.stack,
      );
      throw new BadRequestException(
        `Failed to unassign robotic arms: ${error.message}`,
      );
    }
  }

  /**
   * Update the order of robotic arms in a production line
   * @param productionLineId - Production line ID (CUID)
   * @param roboticArms - Array of robotic arm IDs with their new sort orders
   * @returns Updated production line with reordered robotic arms
   * @throws NotFoundException if production line doesn't exist
   */
  async updateRoboticArmsOrder(
    productionLineId: string,
    roboticArms: Array<{ id: string; sortOrder: number }>,
  ): Promise<ProductionLine> {
    try {
      this.logger.log(
        `Updating order of ${roboticArms.length} robotic arms in production line: ${productionLineId}`,
      );

      // Check if production line exists
      await this.findOne(productionLineId);

      // Update each robotic arm's sortOrder in a transaction
      await this.prisma.$transaction(
        roboticArms.map((arm) =>
          this.prisma.roboticArm.update({
            where: { id: arm.id },
            data: { sortOrder: arm.sortOrder },
          }),
        ),
      );

      // Return updated production line with ordered robotic arms
      const updatedLine = await this.prisma.productionLine.findUnique({
        where: { id: productionLineId },
        include: {
          roboticArms: {
            orderBy: { sortOrder: 'asc' },
          },
        },
      });

      if (!updatedLine) {
        throw new NotFoundException(`Production line with ID ${productionLineId} not found`);
      }

      this.logger.log(`Updated robotic arms order for production line: ${productionLineId}`);
      return updatedLine;
    } catch (error) {
      if (error instanceof NotFoundException) {
        throw error;
      }
      this.logger.error(
        `Failed to update robotic arms order: ${error.message}`,
        error.stack,
      );
      throw new BadRequestException(
        `Failed to update robotic arms order: ${error.message}`,
      );
    }
  }
}
