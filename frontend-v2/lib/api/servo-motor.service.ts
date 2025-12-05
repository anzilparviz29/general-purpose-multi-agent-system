import {
  ServoMotor,
  CreateServoMotorDto,
  UpdateServoMotorDto,
  ServoMotorListResponse,
  ServoMotorResponse,
  DeleteServoMotorResponse,
} from '../types/servo-motor';

/**
 * API Response wrapper for error handling
 */
interface ApiResponse<T> {
  success: boolean;
  data?: T;
  error?: {
    message: string;
    statusCode?: number;
  };
}

/**
 * Servo Motor Service
 * Handles all API calls related to servo motors with proper error handling and input sanitization
 */
class ServoMotorService {
  private readonly baseUrl: string;

  constructor() {
    this.baseUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001';
  }

  /**
   * Sanitize string input to prevent XSS attacks
   */
  private sanitizeString(value: string | undefined | null): string | undefined {
    if (value === undefined || value === null) return undefined;
    const trimmed = String(value).trim();
    if (trimmed === '') return undefined; // Convert empty strings to undefined
    return trimmed.replace(/[<>]/g, '');
  }

  /**
   * Sanitize number input
   */
  private sanitizeNumber(value: number | undefined): number | undefined {
    if (value === undefined || value === null) return undefined;
    const num = Number(value);
    return isNaN(num) ? undefined : num;
  }

  /**
   * Sanitize DTO input before sending to API
   */
  private sanitizeCreateDto(dto: Record<string, any>): Record<string, any> {
    const sanitized: Record<string, any> = {
      motorId: this.sanitizeString(dto.motorId)!,
      motorName: this.sanitizeString(dto.motorName)!,
      roboticArmId: this.sanitizeString(dto.roboticArmId)!,
      jointPosition: this.sanitizeString(dto.jointPosition)!,
      model: this.sanitizeString(dto.model)!,
    };

    // Only add optional fields if they have values
    const manufacturer = this.sanitizeString(dto.manufacturer);
    if (manufacturer !== undefined) sanitized.manufacturer = manufacturer;

    const maxTorque = this.sanitizeNumber(dto.maxTorque);
    if (maxTorque !== undefined) sanitized.maxTorque = maxTorque;

    const maxSpeed = this.sanitizeNumber(dto.maxSpeed);
    if (maxSpeed !== undefined) sanitized.maxSpeed = maxSpeed;

    const ratedVoltage = this.sanitizeString(dto.ratedVoltage);
    if (ratedVoltage !== undefined) sanitized.ratedVoltage = ratedVoltage;

    const ratedCurrent = this.sanitizeString(dto.ratedCurrent);
    if (ratedCurrent !== undefined) sanitized.ratedCurrent = ratedCurrent;

    const encoderResolution = this.sanitizeString(dto.encoderResolution);
    if (encoderResolution !== undefined) sanitized.encoderResolution = encoderResolution;

    const gearRatio = this.sanitizeString(dto.gearRatio);
    if (gearRatio !== undefined) sanitized.gearRatio = gearRatio;

    const serialNumber = this.sanitizeString(dto.serialNumber);
    if (serialNumber !== undefined) sanitized.serialNumber = serialNumber;

    if (dto.installationDate) {
      sanitized.installationDate = new Date(dto.installationDate).toISOString();
    }

    const notes = this.sanitizeString(dto.notes);
    if (notes !== undefined) sanitized.notes = notes;

    // Lifecycle & Maintenance Fields
    const expectedLifespanHours = this.sanitizeNumber(dto.expectedLifespanHours);
    if (expectedLifespanHours !== undefined) sanitized.expectedLifespanHours = expectedLifespanHours;

    const maintenanceIntervalHours = this.sanitizeNumber(dto.maintenanceIntervalHours);
    if (maintenanceIntervalHours !== undefined) sanitized.maintenanceIntervalHours = maintenanceIntervalHours;

    if (dto.lastMaintenanceDate) {
      sanitized.lastMaintenanceDate = new Date(dto.lastMaintenanceDate).toISOString();
    }

    // Operating Specifications
    const operatingTempMin = this.sanitizeNumber(dto.operatingTempMin);
    if (operatingTempMin !== undefined) sanitized.operatingTempMin = operatingTempMin;

    const operatingTempMax = this.sanitizeNumber(dto.operatingTempMax);
    if (operatingTempMax !== undefined) sanitized.operatingTempMax = operatingTempMax;

    const dutyCycle = this.sanitizeString(dto.dutyCycle);
    if (dutyCycle !== undefined) sanitized.dutyCycle = dutyCycle;

    const maxContinuousLoad = this.sanitizeNumber(dto.maxContinuousLoad);
    if (maxContinuousLoad !== undefined) sanitized.maxContinuousLoad = maxContinuousLoad;

    // Monitoring & Safety
    const vibrationThreshold = this.sanitizeNumber(dto.vibrationThreshold);
    if (vibrationThreshold !== undefined) sanitized.vibrationThreshold = vibrationThreshold;

    const lubricationIntervalHours = this.sanitizeNumber(dto.lubricationIntervalHours);
    if (lubricationIntervalHours !== undefined) sanitized.lubricationIntervalHours = lubricationIntervalHours;

    // Warranty & Support
    if (dto.warrantyExpiryDate) {
      sanitized.warrantyExpiryDate = new Date(dto.warrantyExpiryDate).toISOString();
    }

    // Advanced Features
    const sensorPackageType = this.sanitizeString(dto.sensorPackageType);
    if (sensorPackageType !== undefined) sanitized.sensorPackageType = sensorPackageType;

    const firmwareVersion = this.sanitizeString(dto.firmwareVersion);
    if (firmwareVersion !== undefined) sanitized.firmwareVersion = firmwareVersion;

    const digitalTwinId = this.sanitizeString(dto.digitalTwinId);
    if (digitalTwinId !== undefined) sanitized.digitalTwinId = digitalTwinId;

    const environmentalProfile = this.sanitizeString(dto.environmentalProfile);
    if (environmentalProfile !== undefined) sanitized.environmentalProfile = environmentalProfile;

    const criticalityLevel = this.sanitizeString(dto.criticalityLevel);
    if (criticalityLevel !== undefined) sanitized.criticalityLevel = criticalityLevel;

    return sanitized;
  }

  /**
   * Handle API errors with proper logging and user-friendly messages
   */
  private handleError(error: any, context: string): ApiResponse<never> {
    console.error(`${context}:`, error);

    if (error.response) {
      const data = error.response.data;
      let message = 'An error occurred';

      // Handle validation errors from class-validator
      if (data?.message) {
        if (Array.isArray(data.message)) {
          message = data.message.join(', ');
        } else {
          message = data.message;
        }
      } else if (data?.error) {
        message = data.error;
      } else if (error.message) {
        message = error.message;
      }

      return {
        success: false,
        error: {
          message,
          statusCode: error.response.status,
        },
      };
    }

    return {
      success: false,
      error: {
        message: error.message || 'Network error. Please check your connection.',
      },
    };
  }

  /**
   * Create a new servo motor
   */
  async create(dto: Partial<CreateServoMotorDto>): Promise<ApiResponse<ServoMotor>> {
    try {
      console.log('=== DTO BEFORE SANITIZATION ===');
      console.log(JSON.stringify(dto, null, 2));
      
      const sanitizedDto = this.sanitizeCreateDto(dto);
      
      console.log('=== DTO AFTER SANITIZATION ===');
      console.log(JSON.stringify(sanitizedDto, null, 2));

      const response = await fetch(`${this.baseUrl}/servo-motors`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(sanitizedDto),
      });

      const data: ServoMotorResponse = await response.json();
      console.log('Backend response:', data);

      if (!response.ok) {
        throw {
          response: {
            status: response.status,
            data,
          },
        };
      }

      return {
        success: true,
        data: data.data,
      };
    } catch (error) {
      return this.handleError(error, 'Create servo motor');
    }
  }

  /**
   * Get all servo motors with optional filtering
   */
  async getAll(
    roboticArmId?: string,
  ): Promise<ApiResponse<ServoMotor[]>> {
    try {
      const params = new URLSearchParams();
      if (roboticArmId) {
        params.append('roboticArmId', roboticArmId);
      }

      const url = `${this.baseUrl}/servo-motors${params.toString() ? `?${params.toString()}` : ''}`;
      const response = await fetch(url, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
        },
      });

      const data: ServoMotorListResponse = await response.json();

      if (!response.ok) {
        throw {
          response: {
            status: response.status,
            data,
          },
        };
      }

      return {
        success: true,
        data: data.data,
      };
    } catch (error) {
      return this.handleError(error, 'Get servo motors');
    }
  }

  /**
   * Get servo motor by ID
   */
  async getById(id: string): Promise<ApiResponse<ServoMotor>> {
    try {
      const sanitizedId = this.sanitizeString(id);
      if (!sanitizedId) {
        throw new Error('Invalid ID');
      }

      const response = await fetch(`${this.baseUrl}/servo-motors/${sanitizedId}`, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
        },
      });

      const data: ServoMotorResponse = await response.json();

      if (!response.ok) {
        throw {
          response: {
            status: response.status,
            data,
          },
        };
      }

      return {
        success: true,
        data: data.data,
      };
    } catch (error) {
      return this.handleError(error, 'Get servo motor by ID');
    }
  }

  /**
   * Get servo motors by robotic arm ID
   */
  async getByRoboticArm(
    roboticArmId: string,
  ): Promise<ApiResponse<ServoMotor[]>> {
    try {
      const sanitizedId = this.sanitizeString(roboticArmId);
      if (!sanitizedId) {
        throw new Error('Invalid robotic arm ID');
      }

      const response = await fetch(
        `${this.baseUrl}/servo-motors/robotic-arm/${sanitizedId}`,
        {
          method: 'GET',
          headers: {
            'Content-Type': 'application/json',
          },
        },
      );

      const data: ServoMotorListResponse = await response.json();

      if (!response.ok) {
        throw {
          response: {
            status: response.status,
            data,
          },
        };
      }

      return {
        success: true,
        data: data.data,
      };
    } catch (error) {
      return this.handleError(error, 'Get servo motors by robotic arm');
    }
  }

  /**
   * Update servo motor
   */
  async update(
    id: string,
    dto: Record<string, any>,
  ): Promise<ApiResponse<ServoMotor>> {
    try {
      const sanitizedId = this.sanitizeString(id);
      if (!sanitizedId) {
        throw new Error('Invalid ID');
      }

      const sanitizedDto = this.sanitizeCreateDto(dto);

      const response = await fetch(`${this.baseUrl}/servo-motors/${sanitizedId}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(sanitizedDto),
      });

      const data: ServoMotorResponse = await response.json();

      if (!response.ok) {
        throw {
          response: {
            status: response.status,
            data,
          },
        };
      }

      return {
        success: true,
        data: data.data,
      };
    } catch (error) {
      return this.handleError(error, 'Update servo motor');
    }
  }

  /**
   * Delete servo motor
   */
  async delete(id: string): Promise<ApiResponse<void>> {
    try {
      const sanitizedId = this.sanitizeString(id);
      if (!sanitizedId) {
        throw new Error('Invalid ID');
      }

      const response = await fetch(`${this.baseUrl}/servo-motors/${sanitizedId}`, {
        method: 'DELETE',
        headers: {
          'Content-Type': 'application/json',
        },
      });

      const data: DeleteServoMotorResponse = await response.json();

      if (!response.ok) {
        throw {
          response: {
            status: response.status,
            data,
          },
        };
      }

      return {
        success: true,
      };
    } catch (error) {
      return this.handleError(error, 'Delete servo motor');
    }
  }
}

// Export singleton instance
export const servoMotorService = new ServoMotorService();
