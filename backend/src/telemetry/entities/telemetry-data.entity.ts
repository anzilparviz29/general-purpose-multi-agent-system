import { TelemetryData } from '@prisma/client';

/**
 * Entity class for TelemetryData
 * Represents sensor readings from servo motors
 */
export class TelemetryDataEntity implements TelemetryData {
  id: string;
  servoMotorId: string;
  speed: number;
  vibration: number;
  temperature: number;
  current: number;
  voltage: number;
  power: number;
  timestamp: Date;
  createdAt: Date;
}
