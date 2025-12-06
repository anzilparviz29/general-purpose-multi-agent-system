import { Injectable, Logger, Inject, forwardRef } from '@nestjs/common';
import { Interval } from '@nestjs/schedule';
import { PrismaService } from '../prisma/prisma.service';
import { TelemetryService } from './telemetry.service';

/**
 * Service for generating mock telemetry data
 * Automatically generates and inserts telemetry data for active servo motors
 */
@Injectable()
export class TelemetryGeneratorService {
  private readonly logger = new Logger(TelemetryGeneratorService.name);
  private isGenerating = false;

  constructor(
    private readonly prisma: PrismaService,
    @Inject(forwardRef(() => TelemetryService))
    private readonly telemetryService: TelemetryService,
  ) {}

  /**
   * Generate random telemetry data every 30 seconds
   */
  @Interval(3000000)
  async handleDataGeneration() {
    // Prevent overlapping executions
    if (this.isGenerating) {
      return;
    }

    try {
      this.isGenerating = true;

      // Get all servo motors
      const servoMotors = await this.prisma.servoMotor.findMany({
        select: {
          id: true,
          motorId: true,
          motorName: true,
        },
      });

      if (servoMotors.length === 0) {
        this.logger.debug('No servo motors found to generate telemetry data');
        return;
      }

      // Generate telemetry data for each servo motor using TelemetryService
      // This ensures carbon footprint calculations are triggered
      const telemetryDataPromises = servoMotors.map(async (servo) => {
        const telemetryData = this.generateMockTelemetryData(servo.id);
        return this.telemetryService.create(telemetryData);
      });

      await Promise.all(telemetryDataPromises);

      this.logger.debug(
        `Generated telemetry data for ${servoMotors.length} servo motors`,
      );
    } catch (error) {
      this.logger.error('Error generating telemetry data', error);
    } finally {
      this.isGenerating = false;
    }
  }

  /**
   * Generate mock telemetry data for a servo motor
   */
  private generateMockTelemetryData(servoMotorId: string) {
    // Generate realistic values with some variation
    const baseSpeed = 2000; // Base RPM
    const baseVibration = 3; // Base mm/s
    const baseTemperature = 60; // Base Celsius
    const baseVoltage = 24; // Base Volts (typical servo motor voltage)
    const baseCurrent = 2.5; // Base Amperes

    // Add random variation
    const speed =
      baseSpeed + Math.random() * 1000 - 500 + Math.sin(Date.now() / 10000) * 200;
    const vibration =
      baseVibration + Math.random() * 4 + Math.sin(Date.now() / 15000) * 2;
    const temperature =
      baseTemperature + Math.random() * 20 + Math.sin(Date.now() / 20000) * 10;
    
    // Electrical parameters - current varies with load (speed)
    // Higher speed typically means higher current draw
    const speedFactor = speed / baseSpeed;
    const current =
      baseCurrent * speedFactor + Math.random() * 0.5 - 0.25;
    
    // Voltage typically stays relatively stable but can fluctuate slightly
    const voltage =
      baseVoltage + Math.random() * 2 - 1;
    
    // Power = Voltage × Current
    const power = voltage * current;

    return {
      servoMotorId,
      speed: Math.max(0, parseFloat(speed.toFixed(2))),
      vibration: Math.max(0, parseFloat(vibration.toFixed(2))),
      temperature: Math.max(20, parseFloat(temperature.toFixed(2))),
      current: Math.max(0.1, parseFloat(current.toFixed(2))),
      voltage: Math.max(20, parseFloat(voltage.toFixed(2))),
      power: Math.max(2, parseFloat(power.toFixed(2))),
      timestamp: new Date(),
    };
  }

  /**
   * Start generating telemetry data
   */
  startGeneration() {
    this.logger.log('Telemetry data generation started');
  }

  /**
   * Stop generating telemetry data
   */
  stopGeneration() {
    this.isGenerating = false;
    this.logger.log('Telemetry data generation stopped');
  }

  /**
   * Generate telemetry data for a specific servo motor (one-time)
   */
  async generateForServoMotor(servoMotorId: string) {
    try {
      const telemetryData = this.generateMockTelemetryData(servoMotorId);
      // Use TelemetryService to ensure carbon footprint calculation
      const created = await this.telemetryService.create(telemetryData);

      this.logger.log(
        `Generated telemetry data for servo motor: ${servoMotorId}`,
      );
      return created;
    } catch (error) {
      this.logger.error(
        `Error generating telemetry data for servo motor ${servoMotorId}`,
        error,
      );
      throw error;
    }
  }
}
