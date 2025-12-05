import {
  Injectable,
  Logger,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { TelemetryData, ServoMotor } from '@prisma/client';

/**
 * Carbon intensity factors by region (kg CO2 per kWh)
 * Based on IEA and other official sources
 */
export const CARBON_INTENSITY_FACTORS = {
  US_AVERAGE: 0.417, // kg CO2/kWh - US average
  EU_AVERAGE: 0.255, // kg CO2/kWh - EU average
  CHINA: 0.555, // kg CO2/kWh
  INDIA: 0.708, // kg CO2/kWh
  AUSTRALIA: 0.646, // kg CO2/kWh
  JAPAN: 0.469, // kg CO2/kWh
  UK: 0.233, // kg CO2/kWh
  CANADA: 0.130, // kg CO2/kWh
  BRAZIL: 0.074, // kg CO2/kWh
  FRANCE: 0.057, // kg CO2/kWh (nuclear heavy)
  DEFAULT: 0.417, // Default to US average
} as const;

export type CarbonIntensityRegion = keyof typeof CARBON_INTENSITY_FACTORS;

export interface CarbonFootprintCalculation {
  energyConsumedKWh: number;
  carbonFootprintKg: number;
  durationHours: number;
  averagePowerWatts: number;
  carbonIntensityFactor: number;
  region: string;
  calculatedAt: Date;
}

/**
 * Service for calculating and tracking carbon footprint of servo motors
 * Based on power consumption telemetry data and regional carbon intensity factors
 */
@Injectable()
export class CarbonFootprintService {
  private readonly logger = new Logger(CarbonFootprintService.name);

  constructor(private readonly prisma: PrismaService) {}

  /**
   * Calculate carbon footprint from power consumption
   * @param powerWatts - Power consumption in Watts
   * @param durationHours - Duration in hours
   * @param carbonIntensity - Carbon intensity factor (kg CO2/kWh)
   * @returns Carbon footprint in kg CO2
   */
  calculateCarbonFootprint(
    powerWatts: number,
    durationHours: number,
    carbonIntensity: number,
  ): number {
    // Convert watts to kilowatts
    const powerKW = powerWatts / 1000;
    
    // Energy consumed in kWh
    const energyKWh = powerKW * durationHours;
    
    // Carbon footprint in kg CO2
    const carbonKg = energyKWh * carbonIntensity;
    
    return carbonKg;
  }

  /**
   * Get carbon intensity factor for a region
   * @param region - Region identifier
   * @returns Carbon intensity factor in kg CO2/kWh
   */
  getCarbonIntensityFactor(region: string): number {
    const normalizedRegion = region.toUpperCase() as CarbonIntensityRegion;
    return CARBON_INTENSITY_FACTORS[normalizedRegion] || CARBON_INTENSITY_FACTORS.DEFAULT;
  }

  /**
   * Calculate average power consumption from telemetry data
   * @param telemetryData - Array of telemetry readings
   * @returns Average power in Watts
   */
  calculateAveragePower(telemetryData: TelemetryData[]): number {
    if (telemetryData.length === 0) return 0;
    
    const totalPower = telemetryData.reduce((sum, data) => sum + data.power, 0);
    return totalPower / telemetryData.length;
  }

  /**
   * Calculate duration between timestamps in hours
   * @param startTime - Start timestamp
   * @param endTime - End timestamp
   * @returns Duration in hours
   */
  calculateDurationHours(startTime: Date, endTime: Date): number {
    const diffMs = endTime.getTime() - startTime.getTime();
    return diffMs / (1000 * 60 * 60); // Convert ms to hours
  }

  /**
   * Update carbon footprint for a servo motor based on new telemetry data
   * @param servoMotorId - ID of the servo motor
   * @param newTelemetryData - New telemetry data points
   * @returns Updated carbon footprint calculation
   */
  async updateCarbonFootprintFromTelemetry(
    servoMotorId: string,
    newTelemetryData: TelemetryData[],
  ): Promise<CarbonFootprintCalculation | null> {
    try {
      // Get servo motor with current carbon footprint data
      const servoMotor = await this.prisma.servoMotor.findUnique({
        where: { id: servoMotorId },
        include: {
          telemetryData: {
            where: {
              timestamp: {
                gt: new Date(Date.now() - 24 * 60 * 60 * 1000), // Last 24 hours
              },
            },
            orderBy: { timestamp: 'desc' },
            take: 100, // Limit for performance
          },
        },
      });

      if (!servoMotor) {
        this.logger.warn(`Servo motor ${servoMotorId} not found`);
        return null;
      }

      // If no telemetry data, return null
      if (newTelemetryData.length === 0) {
        return null;
      }

      // Calculate time range
      const sortedTelemetry = newTelemetryData.sort(
        (a, b) => a.timestamp.getTime() - b.timestamp.getTime(),
      );
      
      let effectiveDuration: number;
      
      if (newTelemetryData.length === 1) {
        // For single data point, assume 30 seconds (typical generation interval)
        effectiveDuration = 30 / 3600; // 30 seconds in hours
      } else {
        const startTime = sortedTelemetry[0].timestamp;
        const endTime = sortedTelemetry[sortedTelemetry.length - 1].timestamp;
        const durationHours = this.calculateDurationHours(startTime, endTime);
        // If duration is too small, use a minimum of 30 seconds
        effectiveDuration = Math.max(durationHours, 30 / 3600);
      }

      // Calculate average power consumption
      const averagePowerWatts = this.calculateAveragePower(newTelemetryData);

      // Get carbon intensity factor
      const region = servoMotor.carbonIntensityRegion || 'US_AVERAGE';
      const carbonIntensityFactor = this.getCarbonIntensityFactor(region);

      this.logger.log(
        `Carbon calculation for servo ${servoMotorId}: power=${averagePowerWatts}W, duration=${effectiveDuration}h, intensity=${carbonIntensityFactor}`,
      );

      // Calculate incremental carbon footprint
      const incrementalCarbonKg = this.calculateCarbonFootprint(
        averagePowerWatts,
        effectiveDuration,
        carbonIntensityFactor,
      );

      // Update cumulative carbon footprint
      const currentTotalKg = servoMotor.totalCarbonFootprintKg || 0;
      const newTotalKg = currentTotalKg + incrementalCarbonKg;

      // Update the servo motor record
      await this.prisma.servoMotor.update({
        where: { id: servoMotorId },
        data: {
          totalCarbonFootprintKg: newTotalKg,
          lastCarbonCalculationAt: new Date(),
        },
      });

      const calculation: CarbonFootprintCalculation = {
        energyConsumedKWh: (averagePowerWatts / 1000) * effectiveDuration,
        carbonFootprintKg: incrementalCarbonKg,
        durationHours: effectiveDuration,
        averagePowerWatts,
        carbonIntensityFactor,
        region,
        calculatedAt: new Date(),
      };

      this.logger.log(
        `Updated carbon footprint for servo ${servoMotorId}: +${incrementalCarbonKg.toFixed(4)} kg CO2 (total: ${newTotalKg.toFixed(4)} kg)`,
      );

      return calculation;
    } catch (error) {
      this.logger.error(
        `Failed to update carbon footprint for servo ${servoMotorId}:`,
        error,
      );
      throw error;
    }
  }

  /**
   * Get carbon footprint summary for a servo motor
   * @param servoMotorId - ID of the servo motor
   * @returns Carbon footprint summary
   */
  async getCarbonFootprintSummary(servoMotorId: string) {
    const servoMotor = await this.prisma.servoMotor.findUnique({
      where: { id: servoMotorId },
      select: {
        id: true,
        motorName: true,
        totalCarbonFootprintKg: true,
        lastCarbonCalculationAt: true,
        carbonIntensityRegion: true,
        createdAt: true,
      },
    });

    if (!servoMotor) {
      return null;
    }

    const totalKg = servoMotor.totalCarbonFootprintKg || 0;
    const daysSinceInstallation = Math.max(
      1,
      (Date.now() - servoMotor.createdAt.getTime()) / (1000 * 60 * 60 * 24),
    );

    return {
      servoMotorId: servoMotor.id,
      motorName: servoMotor.motorName,
      totalCarbonFootprintKg: totalKg,
      dailyAverageKg: totalKg / daysSinceInstallation,
      lastCalculationAt: servoMotor.lastCarbonCalculationAt,
      carbonIntensityRegion: servoMotor.carbonIntensityRegion,
      formattedTotal: this.formatCarbonFootprint(totalKg),
    };
  }

  /**
   * Update carbon intensity region for a servo motor
   * @param servoMotorId - ID of the servo motor
   * @param region - New carbon intensity region
   */
  async updateCarbonIntensityRegion(
    servoMotorId: string,
    region: string,
  ): Promise<void> {
    const carbonIntensityFactor = this.getCarbonIntensityFactor(region);
    
    await this.prisma.servoMotor.update({
      where: { id: servoMotorId },
      data: {
        carbonIntensityRegion: region,
      },
    });

    this.logger.log(
      `Updated carbon intensity region for servo ${servoMotorId} to ${region} (${carbonIntensityFactor} kg CO2/kWh)`,
    );
  }

  /**
   * Format carbon footprint for display
   * @param carbonKg - Carbon footprint in kg CO2
   * @returns Formatted string with appropriate unit
   */
  formatCarbonFootprint(carbonKg: number): string {
    if (carbonKg < 1) {
      return `${(carbonKg * 1000).toFixed(0)} g CO₂`;
    } else if (carbonKg < 1000) {
      return `${carbonKg.toFixed(2)} kg CO₂`;
    } else {
      return `${(carbonKg / 1000).toFixed(2)} tonnes CO₂`;
    }
  }

  /**
   * Get carbon footprint statistics for all servo motors in a robotic arm
   * @param roboticArmId - ID of the robotic arm
   * @returns Aggregated carbon footprint statistics
   */
  async getRoboticArmCarbonFootprint(roboticArmId: string) {
    const servoMotors = await this.prisma.servoMotor.findMany({
      where: { roboticArmId },
      select: {
        id: true,
        motorName: true,
        jointPosition: true,
        totalCarbonFootprintKg: true,
        lastCarbonCalculationAt: true,
        carbonIntensityRegion: true,
      },
    });

    const totalCarbonKg = servoMotors.reduce(
      (sum, motor) => sum + (motor.totalCarbonFootprintKg || 0),
      0,
    );

    const averageKg = servoMotors.length > 0 ? totalCarbonKg / servoMotors.length : 0;

    return {
      roboticArmId,
      servoCount: servoMotors.length,
      totalCarbonFootprintKg: totalCarbonKg,
      averageCarbonFootprintKg: averageKg,
      formattedTotal: this.formatCarbonFootprint(totalCarbonKg),
      servoMotors: servoMotors.map(motor => ({
        id: motor.id,
        motorName: motor.motorName,
        jointPosition: motor.jointPosition,
        carbonFootprintKg: motor.totalCarbonFootprintKg || 0,
        formatted: this.formatCarbonFootprint(motor.totalCarbonFootprintKg || 0),
        lastCalculationAt: motor.lastCarbonCalculationAt,
        region: motor.carbonIntensityRegion,
      })),
    };
  }
}