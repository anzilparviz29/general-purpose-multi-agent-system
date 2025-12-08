import {
  TelemetryData,
  CreateTelemetryDataDto,
  TelemetryDataResponse,
  TelemetryDataListResponse,
  TelemetryStatisticsResponse,
} from '../types/telemetry';

/**
 * Service for telemetry data API operations
 * Implements secure communication with backend
 */
class TelemetryService {
  private baseUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001';

  /**
   * Sanitize string input to prevent XSS
   */
  private sanitizeString(value: string): string {
    return value.trim().replace(/[<>]/g, '');
  }

  /**
   * Sanitize number input
   */
  private sanitizeNumber(value: number): number {
    const num = Number(value);
    return isNaN(num) ? 0 : num;
  }

  /**
   * Sanitize telemetry DTO
   */
  private sanitizeCreateDto(
    dto: CreateTelemetryDataDto
  ): CreateTelemetryDataDto {
    return {
      servoMotorId: this.sanitizeString(dto.servoMotorId),
      speed: this.sanitizeNumber(dto.speed),
      vibration: this.sanitizeNumber(dto.vibration),
      temperature: this.sanitizeNumber(dto.temperature),
      current: this.sanitizeNumber(dto.current),
      voltage: this.sanitizeNumber(dto.voltage),
      power: this.sanitizeNumber(dto.power),
    };
  }

  /**
   * Handle API errors consistently
   */
  private handleError(error: any): string {
    if (error.response?.data?.message) {
      return Array.isArray(error.response.data.message)
        ? error.response.data.message.join(', ')
        : error.response.data.message;
    }
    return error.message || 'An unexpected error occurred';
  }

  /**
   * Create telemetry data
   */
  async create(
    dto: CreateTelemetryDataDto
  ): Promise<TelemetryDataResponse> {
    try {
      const sanitizedDto = this.sanitizeCreateDto(dto);

      const response = await fetch(`${this.baseUrl}/telemetry`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(sanitizedDto),
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.message || 'Failed to create telemetry data');
      }

      return await response.json();
    } catch (error) {
      throw new Error(this.handleError(error));
    }
  }

  /**
   * Batch create telemetry data
   */
  async createBatch(
    data: CreateTelemetryDataDto[]
  ): Promise<{ success: boolean; data: { count: number } }> {
    try {
      const sanitizedData = data.map((dto) => this.sanitizeCreateDto(dto));

      const response = await fetch(`${this.baseUrl}/telemetry/batch`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(sanitizedData),
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.message || 'Failed to create batch telemetry data');
      }

      return await response.json();
    } catch (error) {
      throw new Error(this.handleError(error));
    }
  }

  /**
   * Get telemetry data for a servo motor
   */
  async getByServoMotor(
    servoMotorId: string,
    limit = 100,
    startDate?: string,
    endDate?: string
  ): Promise<TelemetryDataListResponse> {
    try {
      const sanitizedId = this.sanitizeString(servoMotorId);
      const params = new URLSearchParams({ limit: limit.toString() });

      if (startDate) params.append('startDate', startDate);
      if (endDate) params.append('endDate', endDate);

      const response = await fetch(
        `${this.baseUrl}/telemetry/servo-motor/${sanitizedId}?${params}`,
        { method: 'GET' }
      );

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.message || 'Failed to fetch telemetry data');
      }

      return await response.json();
    } catch (error) {
      throw new Error(this.handleError(error));
    }
  }

  /**
   * Get latest telemetry data for a servo motor
   */
  async getLatest(servoMotorId: string): Promise<TelemetryDataResponse> {
    try {
      const sanitizedId = this.sanitizeString(servoMotorId);

      const response = await fetch(
        `${this.baseUrl}/telemetry/servo-motor/${sanitizedId}/latest`,
        { method: 'GET' }
      );

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.message || 'Failed to fetch latest telemetry data');
      }

      return await response.json();
    } catch (error) {
      throw new Error(this.handleError(error));
    }
  }

  /**
   * Get telemetry statistics for a servo motor
   */
  async getStatistics(
    servoMotorId: string,
    hours = 24
  ): Promise<TelemetryStatisticsResponse> {
    try {
      const sanitizedId = this.sanitizeString(servoMotorId);
      const params = new URLSearchParams({ hours: hours.toString() });

      const response = await fetch(
        `${this.baseUrl}/telemetry/servo-motor/${sanitizedId}/statistics?${params}`,
        { method: 'GET' }
      );

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.message || 'Failed to fetch statistics');
      }

      return await response.json();
    } catch (error) {
      throw new Error(this.handleError(error));
    }
  }
}

// Export singleton instance
export const telemetryService = new TelemetryService();
