import {
  Controller,
  Get,
  Patch,
  Param,
  Body,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import { CarbonFootprintService } from './carbon-footprint.service';
import { UpdateCarbonIntensityRegionDto } from './dto/update-carbon-intensity-region.dto';
import {
  CarbonFootprintSummaryEntity,
  RoboticArmCarbonFootprintEntity,
} from './entities/carbon-footprint.entity';


/**
 * Controller for carbon footprint management
 * Provides endpoints for tracking and calculating carbon footprint of servo motors
 */
@Controller()
export class CarbonFootprintController {
  constructor(
    private readonly carbonFootprintService: CarbonFootprintService,
  ) {}

  /**
   * Get carbon footprint summary for a specific servo motor
   * GET /servo-motors/:id/carbon-footprint
   */
  @Get('servo-motors/:id/carbon-footprint')
  async getServoMotorCarbonFootprint(
    @Param('id') servoMotorId: string,
  ): Promise<CarbonFootprintSummaryEntity> {
    const summary = await this.carbonFootprintService.getCarbonFootprintSummary(
      servoMotorId,
    );

    if (!summary) {
      throw new NotFoundException(`Servo motor with ID ${servoMotorId} not found`);
    }

    return summary;
  }

  /**
   * Get carbon footprint for all servo motors in a robotic arm
   * GET /robotic-arms/:id/carbon-footprint
   */
  @Get('robotic-arms/:id/carbon-footprint')
  async getRoboticArmCarbonFootprint(
    @Param('id') roboticArmId: string,
  ): Promise<RoboticArmCarbonFootprintEntity> {
    const carbonFootprint = await this.carbonFootprintService.getRoboticArmCarbonFootprint(
      roboticArmId,
    );

    return carbonFootprint;
  }

  /**
   * Update carbon intensity region for a servo motor
   * PATCH /servo-motors/:id/carbon-intensity-region
   */
  @Patch('servo-motors/:id/carbon-intensity-region')
  async updateCarbonIntensityRegion(
    @Param('id') servoMotorId: string,
    @Body() updateDto: UpdateCarbonIntensityRegionDto,
  ): Promise<{ message: string }> {
    if (!updateDto.region) {
      throw new BadRequestException('Region is required');
    }

    await this.carbonFootprintService.updateCarbonIntensityRegion(
      servoMotorId,
      updateDto.region,
    );

    return {
      message: `Carbon intensity region updated to ${updateDto.region}`,
    };
  }

  /**
   * Get available carbon intensity regions
   * GET /carbon-footprint/regions
   */
  @Get('carbon-footprint/regions')
  getCarbonIntensityRegions(): Array<{
    region: string;
    factor: number;
    description: string;
  }> {
    return [
      {
        region: 'US_AVERAGE',
        factor: 0.417,
        description: 'United States (Average)',
      },
      {
        region: 'EU_AVERAGE',
        factor: 0.255,
        description: 'European Union (Average)',
      },
      { region: 'CHINA', factor: 0.555, description: 'China' },
      { region: 'INDIA', factor: 0.708, description: 'India' },
      { region: 'AUSTRALIA', factor: 0.646, description: 'Australia' },
      { region: 'JAPAN', factor: 0.469, description: 'Japan' },
      { region: 'UK', factor: 0.233, description: 'United Kingdom' },
      { region: 'CANADA', factor: 0.130, description: 'Canada' },
      { region: 'BRAZIL', factor: 0.074, description: 'Brazil' },
      { region: 'FRANCE', factor: 0.057, description: 'France' },
    ];
  }
}