import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Delete,
  HttpCode,
  HttpStatus,
  UseInterceptors,
  Query,
  ValidationPipe,
  UsePipes,
  Logger,
} from '@nestjs/common';
import { ProductionLineService } from './production-line.service';
import { CreateProductionLineDto } from './dto/create-production-line.dto';
import { UpdateProductionLineDto } from './dto/update-production-line.dto';

/**
 * REST API Controller for Production Line Management
 * Implements CRUD operations with proper HTTP status codes and error handling
 * Follows NestJS best practices for REST API design and security
 *
 * All endpoints use ValidationPipe for automatic DTO validation
 * Responses follow a consistent format: { success: boolean, data: any, error?: string }
 */
@Controller('production-lines')
@UsePipes(new ValidationPipe({ 
  whitelist: true, // Strip properties that don't have decorators
  forbidNonWhitelisted: true, // Throw error if non-whitelisted properties are present
  transform: true, // Automatically transform payloads to DTO instances
  transformOptions: {
    enableImplicitConversion: true, // Convert primitive types automatically
  },
}))
export class ProductionLineController {
  private readonly logger = new Logger(ProductionLineController.name);

  constructor(private readonly productionLineService: ProductionLineService) {}

  /**
   * Create a new production line
   * POST /production-lines
   * @param createDto - Validated production line data
   * @returns Created production line wrapped in success response
   */
  @Post()
  @HttpCode(HttpStatus.CREATED)
  async create(@Body() createDto: CreateProductionLineDto) {
    try {
      this.logger.log(`Creating production line: ${createDto.lineId}`);
      const productionLine = await this.productionLineService.create(createDto);
      return {
        success: true,
        data: productionLine,
      };
    } catch (error) {
      this.logger.error(`Failed to create production line: ${error.message}`);
      return {
        success: false,
        data: null,
        error: error.message,
      };
    }
  }

  /**
   * Get all production lines
   * GET /production-lines
   * @param status - Optional filter by status
   * @param lineType - Optional filter by line type
   * @returns Array of production lines wrapped in success response
   */
  @Get()
  @HttpCode(HttpStatus.OK)
  async findAll(
    @Query('status') status?: string,
    @Query('lineType') lineType?: string,
  ) {
    try {
      this.logger.log('Retrieving all production lines');
      let productionLines;

      if (status) {
        productionLines = await this.productionLineService.findByStatus(status);
      } else if (lineType) {
        productionLines = await this.productionLineService.findByType(lineType);
      } else {
        productionLines = await this.productionLineService.findAll();
      }

      return {
        success: true,
        data: productionLines,
      };
    } catch (error) {
      this.logger.error(`Failed to retrieve production lines: ${error.message}`);
      return {
        success: false,
        data: [],
        error: error.message,
      };
    }
  }

  /**
   * Get a specific production line by ID
   * GET /production-lines/:id
   * @param id - Production line ID (CUID)
   * @returns Production line wrapped in success response
   */
  @Get(':id')
  @HttpCode(HttpStatus.OK)
  async findOne(@Param('id') id: string) {
    try {
      this.logger.log(`Retrieving production line: ${id}`);
      const productionLine = await this.productionLineService.findOne(id);
      return {
        success: true,
        data: productionLine,
      };
    } catch (error) {
      this.logger.error(`Failed to retrieve production line: ${error.message}`);
      return {
        success: false,
        data: null,
        error: error.message,
      };
    }
  }

  /**
   * Get a production line by lineId
   * GET /production-lines/by-line-id/:lineId
   * @param lineId - Production line identifier
   * @returns Production line wrapped in success response
   */
  @Get('by-line-id/:lineId')
  @HttpCode(HttpStatus.OK)
  async findByLineId(@Param('lineId') lineId: string) {
    try {
      this.logger.log(`Retrieving production line by lineId: ${lineId}`);
      const productionLine = await this.productionLineService.findByLineId(lineId);
      return {
        success: true,
        data: productionLine,
      };
    } catch (error) {
      this.logger.error(`Failed to retrieve production line: ${error.message}`);
      return {
        success: false,
        data: null,
        error: error.message,
      };
    }
  }

  /**
   * Update an existing production line
   * PATCH /production-lines/:id
   * @param id - Production line ID (CUID)
   * @param updateDto - Validated update data
   * @returns Updated production line wrapped in success response
   */
  @Patch(':id')
  @HttpCode(HttpStatus.OK)
  async update(
    @Param('id') id: string,
    @Body() updateDto: UpdateProductionLineDto,
  ) {
    try {
      this.logger.log(`Updating production line: ${id}`);
      const productionLine = await this.productionLineService.update(id, updateDto);
      return {
        success: true,
        data: productionLine,
      };
    } catch (error) {
      this.logger.error(`Failed to update production line: ${error.message}`);
      return {
        success: false,
        data: null,
        error: error.message,
      };
    }
  }

  /**
   * Delete a production line
   * DELETE /production-lines/:id
   * @param id - Production line ID (CUID)
   * @returns Deleted production line wrapped in success response
   */
  @Delete(':id')
  @HttpCode(HttpStatus.OK)
  async remove(@Param('id') id: string) {
    try {
      this.logger.log(`Deleting production line: ${id}`);
      const productionLine = await this.productionLineService.remove(id);
      return {
        success: true,
        data: productionLine,
      };
    } catch (error) {
      this.logger.error(`Failed to delete production line: ${error.message}`);
      return {
        success: false,
        data: null,
        error: error.message,
      };
    }
  }

  /**
   * Assign robotic arms to a production line
   * POST /production-lines/:id/robotic-arms
   * @param id - Production line ID (CUID)
   * @param body - Object containing array of robotic arm IDs
   * @returns Updated production line with assigned robotic arms
   */
  @Post(':id/robotic-arms')
  @HttpCode(HttpStatus.OK)
  async assignRoboticArms(
    @Param('id') id: string,
    @Body('roboticArmIds') roboticArmIds: string[],
  ) {
    try {
      this.logger.log(`Assigning robotic arms to production line: ${id}`);
      const productionLine = await this.productionLineService.assignRoboticArms(
        id,
        roboticArmIds,
      );
      return {
        success: true,
        data: productionLine,
      };
    } catch (error) {
      this.logger.error(`Failed to assign robotic arms: ${error.message}`);
      return {
        success: false,
        data: null,
        error: error.message,
      };
    }
  }

  /**
   * Unassign robotic arms from a production line
   * DELETE /production-lines/:id/robotic-arms
   * @param id - Production line ID (CUID)
   * @param body - Object containing array of robotic arm IDs
   * @returns Updated production line
   */
  @Delete(':id/robotic-arms')
  @HttpCode(HttpStatus.OK)
  async unassignRoboticArms(
    @Param('id') id: string,
    @Body('roboticArmIds') roboticArmIds: string[],
  ) {
    try {
      this.logger.log(`Unassigning robotic arms from production line: ${id}`);
      const productionLine = await this.productionLineService.unassignRoboticArms(
        id,
        roboticArmIds,
      );
      return {
        success: true,
        data: productionLine,
      };
    } catch (error) {
      this.logger.error(`Failed to unassign robotic arms: ${error.message}`);
      return {
        success: false,
        data: null,
        error: error.message,
      };
    }
  }

  /**
   * Update the order of robotic arms in a production line
   * PATCH /production-lines/:id/robotic-arms/order
   * @param id - Production line ID (CUID)
   * @param body - Object containing array of robotic arm IDs with sort orders
   * @returns Updated production line with reordered robotic arms
   */
  @Patch(':id/robotic-arms/order')
  @HttpCode(HttpStatus.OK)
  async updateRoboticArmsOrder(
    @Param('id') id: string,
    @Body('roboticArms') roboticArms: Array<{ id: string; sortOrder: number }>,
  ) {
    try {
      this.logger.log(`Updating robotic arms order for production line: ${id}`);
      const productionLine = await this.productionLineService.updateRoboticArmsOrder(
        id,
        roboticArms,
      );
      return {
        success: true,
        data: productionLine,
      };
    } catch (error) {
      this.logger.error(`Failed to update robotic arms order: ${error.message}`);
      return {
        success: false,
        data: null,
        error: error.message,
      };
    }
  }
}
