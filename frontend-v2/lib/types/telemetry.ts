/**
 * Telemetry data interface
 * Represents sensor readings from servo motors
 */
export interface TelemetryData {
  id: string;
  servoMotorId: string;
  speed: number; // RPM
  vibration: number; // mm/s
  temperature: number; // Celsius
  current: number; // Amperes
  voltage: number; // Volts
  power: number; // Watts
  timestamp: Date | string;
  createdAt: Date | string;
  servoMotor?: {
    motorId: string;
    motorName: string;
    jointPosition: string;
  };
}

/**
 * DTO for creating telemetry data
 */
export interface CreateTelemetryDataDto {
  servoMotorId: string;
  speed: number;
  vibration: number;
  temperature: number;
  current: number;
  voltage: number;
  power: number;
}

/**
 * Telemetry statistics interface
 */
export interface TelemetryStatistics {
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
}

/**
 * API response for telemetry data
 */
export interface TelemetryDataResponse {
  success: boolean;
  data: TelemetryData;
  message?: string;
}

/**
 * API response for telemetry data list
 */
export interface TelemetryDataListResponse {
  success: boolean;
  data: TelemetryData[];
  count: number;
}

/**
 * API response for telemetry statistics
 */
export interface TelemetryStatisticsResponse {
  success: boolean;
  data: TelemetryStatistics;
}
