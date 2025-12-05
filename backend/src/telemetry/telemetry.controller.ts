import {
  Controller,
  Get,
  Post,
  Body,
  Param,
  Query,
  HttpCode,
  HttpStatus,
  ValidationPipe,
  UsePipes,
  Logger,
  ParseIntPipe,
  DefaultValuePipe,
} from '@nestjs/common';
import { TelemetryService } from './telemetry.service';
import { CreateTelemetryDataDto } from './dto/create-telemetry-data.dto';

/**
 * Controller for telemetry data endpoints
 * Handles sensor readings and statistics
 */
@Controller('telemetry')
@UsePipes(
  new ValidationPipe({
    whitelist: true,
    forbidNonWhitelisted: true,
    transform: true,
  }),
)
export class TelemetryController {
  private readonly logger = new Logger(TelemetryController.name);

  constructor(private readonly telemetryService: TelemetryService) {}

  /**
   * Create new telemetry data
   * POST /telemetry
   */
  @Post()
  @HttpCode(HttpStatus.CREATED)
  async create(@Body() createTelemetryDataDto: CreateTelemetryDataDto) {
    this.logger.log(
      `Creating telemetry data for servo motor: ${createTelemetryDataDto.servoMotorId}`,
    );
    const telemetryData =
      await this.telemetryService.create(createTelemetryDataDto);
    return {
      success: true,
      data: telemetryData,
      message: 'Telemetry data created successfully',
    };
  }

  /**
   * Batch create telemetry data
   * POST /telemetry/batch
   */
  @Post('batch')
  @HttpCode(HttpStatus.CREATED)
  async createBatch(@Body() data: CreateTelemetryDataDto[]) {
    this.logger.log(`Creating ${data.length} telemetry records in batch`);
    const result = await this.telemetryService.createBatch(data);
    return {
      success: true,
      data: result,
      message: `Created ${result.count} telemetry records`,
    };
  }

  /**
   * Get telemetry data for a servo motor
   * GET /telemetry/servo-motor/:servoMotorId
   */
  @Get('servo-motor/:servoMotorId')
  async findByServoMotor(
    @Param('servoMotorId') servoMotorId: string,
    @Query('limit', new DefaultValuePipe(100), ParseIntPipe) limit: number,
    @Query('startDate') startDate?: string,
    @Query('endDate') endDate?: string,
  ) {
    this.logger.log(`Fetching telemetry data for servo motor: ${servoMotorId}`);

    const start = startDate ? new Date(startDate) : undefined;
    const end = endDate ? new Date(endDate) : undefined;

    const telemetryData = await this.telemetryService.findByServoMotor(
      servoMotorId,
      limit,
      start,
      end,
    );

    return {
      success: true,
      data: telemetryData,
      count: telemetryData.length,
    };
  }

  /**
   * Get latest telemetry data for a servo motor
   * GET /telemetry/servo-motor/:servoMotorId/latest
   */
  @Get('servo-motor/:servoMotorId/latest')
  async findLatest(@Param('servoMotorId') servoMotorId: string) {
    this.logger.log(
      `Fetching latest telemetry data for servo motor: ${servoMotorId}`,
    );
    const telemetryData = await this.telemetryService.findLatest(servoMotorId);
    return {
      success: true,
      data: telemetryData,
    };
  }

  /**
   * Get telemetry statistics for a servo motor
   * GET /telemetry/servo-motor/:servoMotorId/statistics
   */
  @Get('servo-motor/:servoMotorId/statistics')
  async getStatistics(
    @Param('servoMotorId') servoMotorId: string,
    @Query('hours', new DefaultValuePipe(24), ParseIntPipe) hours: number,
  ) {
    this.logger.log(
      `Fetching statistics for servo motor: ${servoMotorId} (${hours} hours)`,
    );
    const statistics = await this.telemetryService.getStatistics(
      servoMotorId,
      hours,
    );
    return {
      success: true,
      data: statistics,
    };
  }

  /**
   * Create telemetry data with carbon footprint calculation
   * POST /telemetry/with-carbon-footprint
   */
  @Post('with-carbon-footprint')
  @HttpCode(HttpStatus.CREATED)
  async createWithCarbonFootprint(@Body() createTelemetryDataDto: CreateTelemetryDataDto) {
    this.logger.log(
      `Creating telemetry data with carbon footprint for servo motor: ${createTelemetryDataDto.servoMotorId}`,
    );
    const result = await this.telemetryService.createWithCarbonFootprint(createTelemetryDataDto);
    return {
      success: true,
      data: result,
    };
  }
}
