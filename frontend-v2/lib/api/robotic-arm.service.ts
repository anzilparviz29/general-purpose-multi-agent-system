/**
 * Robotic Arm API Service
 * Implements secure API calls with proper error handling, input sanitization,
 * and best practices for Next.js frontend-backend communication
 */

import {
  CreateRoboticArmDto,
  UpdateRoboticArmDto,
  RoboticArm,
  ApiResponse,
  ApiError,
  ArmStatus,
} from '@/lib/types/robotic-arm';

/**
 * Get API base URL from environment with fallback
 */
const getApiBaseUrl = (): string => {
  return process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001';
};

/**
 * Custom error class for API errors
 */
export class RoboticArmApiError extends Error {
  constructor(
    message: string,
    public statusCode: number,
    public errors?: string[]
  ) {
    super(message);
    this.name = 'RoboticArmApiError';
  }
}

/**
 * Sanitize string input to prevent XSS attacks
 */
const sanitizeString = (input: string): string => {
  return input
    .trim()
    .replace(/[<>]/g, '') // Remove potential HTML tags
    .substring(0, 1000); // Limit length
};

/**
 * Sanitize CreateRoboticArmDto input
 */
const sanitizeCreateDto = (dto: CreateRoboticArmDto): CreateRoboticArmDto => {
  return {
    name: sanitizeString(dto.name),
    model: sanitizeString(dto.model),
    manufacturer: sanitizeString(dto.manufacturer),
    serialNumber: sanitizeString(dto.serialNumber).toUpperCase(),
    status: dto.status,
    installationDate: dto.installationDate,
    lastMaintenanceAt: dto.lastMaintenanceAt,
    operationalHours: dto.operationalHours,
    maxReach: Number(dto.maxReach),
    payload: Number(dto.payload),
    repeatability: Number(dto.repeatability),
    ipRating: dto.ipRating ? sanitizeString(dto.ipRating).toUpperCase() : undefined,
    voltage: Number(dto.voltage),
    powerConsumption: Number(dto.powerConsumption),
    location: sanitizeString(dto.location),
    description: dto.description ? sanitizeString(dto.description) : undefined,
  };
};

/**
 * Make an API request with proper error handling
 */
async function apiRequest<T>(
  endpoint: string,
  options: RequestInit = {}
): Promise<ApiResponse<T>> {
  const baseUrl = getApiBaseUrl();
  const url = `${baseUrl}${endpoint}`;

  try {
    const response = await fetch(url, {
      ...options,
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
        ...options.headers,
      },
      // Disable caching for mutations, enable for reads
      cache: options.method === 'GET' ? 'no-store' : 'no-store',
    });

    // Handle non-JSON responses
    const contentType = response.headers.get('content-type');
    if (!contentType || !contentType.includes('application/json')) {
      throw new RoboticArmApiError(
        'Invalid response format from server',
        response.status
      );
    }

    const data = await response.json();

    // Handle error responses
    if (!response.ok) {
      const apiError = data as ApiError;
      const errorMessage = Array.isArray(apiError.message)
        ? apiError.message[0]
        : apiError.message;
      const errorMessages = Array.isArray(apiError.message)
        ? apiError.message
        : [apiError.message];

      throw new RoboticArmApiError(
        errorMessage,
        apiError.statusCode || response.status,
        errorMessages
      );
    }

    // Check if response is already wrapped with { success, data }
    if (data && typeof data === 'object' && 'success' in data && 'data' in data) {
      return {
        data: data.data as T,
        success: true,
      };
    }

    // Return unwrapped data
    return {
      data: data as T,
      success: true,
    };
  } catch (error) {
    // Network or parsing errors
    if (error instanceof RoboticArmApiError) {
      return {
        error: {
          message: error.errors || [error.message],
          error: error.name,
          statusCode: error.statusCode,
        },
        success: false,
      };
    }

    // Unknown errors
    return {
      error: {
        message: ['An unexpected error occurred. Please try again.'],
        error: 'UnknownError',
        statusCode: 500,
      },
      success: false,
    };
  }
}

/**
 * Robotic Arm API Service
 */
export const roboticArmService = {
  /**
   * Create a new robotic arm
   */
  async create(dto: CreateRoboticArmDto): Promise<ApiResponse<RoboticArm>> {
    // Sanitize input before sending
    const sanitizedDto = sanitizeCreateDto(dto);

    return apiRequest<RoboticArm>('/robotic-arms', {
      method: 'POST',
      body: JSON.stringify(sanitizedDto),
    });
  },

  /**
   * Get all robotic arms with optional filters
   */
  async getAll(params?: {
    status?: ArmStatus;
    location?: string;
  }): Promise<ApiResponse<RoboticArm[]>> {
    const searchParams = new URLSearchParams();
    if (params?.status) {
      searchParams.append('status', params.status);
    }
    if (params?.location) {
      searchParams.append('location', params.location);
    }

    const queryString = searchParams.toString();
    const endpoint = queryString ? `/robotic-arms?${queryString}` : '/robotic-arms';

    return apiRequest<RoboticArm[]>(endpoint, {
      method: 'GET',
    });
  },

  /**
   * Get a single robotic arm by ID
   */
  async getById(id: string): Promise<ApiResponse<RoboticArm>> {
    return apiRequest<RoboticArm>(`/robotic-arms/${id}`, {
      method: 'GET',
    });
  },

  /**
   * Update a robotic arm
   */
  async update(
    id: string,
    dto: UpdateRoboticArmDto
  ): Promise<ApiResponse<RoboticArm>> {
    // Sanitize input
    const sanitizedDto: UpdateRoboticArmDto = {};
    if (dto.name) sanitizedDto.name = sanitizeString(dto.name);
    if (dto.model) sanitizedDto.model = sanitizeString(dto.model);
    if (dto.manufacturer) sanitizedDto.manufacturer = sanitizeString(dto.manufacturer);
    if (dto.serialNumber) sanitizedDto.serialNumber = sanitizeString(dto.serialNumber).toUpperCase();
    if (dto.status) sanitizedDto.status = dto.status;
    if (dto.installationDate) sanitizedDto.installationDate = dto.installationDate;
    if (dto.lastMaintenanceAt) sanitizedDto.lastMaintenanceAt = dto.lastMaintenanceAt;
    if (dto.operationalHours !== undefined) sanitizedDto.operationalHours = Number(dto.operationalHours);
    if (dto.maxReach !== undefined) sanitizedDto.maxReach = Number(dto.maxReach);
    if (dto.payload !== undefined) sanitizedDto.payload = Number(dto.payload);
    if (dto.repeatability !== undefined) sanitizedDto.repeatability = Number(dto.repeatability);
    if (dto.ipRating) sanitizedDto.ipRating = sanitizeString(dto.ipRating).toUpperCase();
    if (dto.voltage !== undefined) sanitizedDto.voltage = Number(dto.voltage);
    if (dto.powerConsumption !== undefined) sanitizedDto.powerConsumption = Number(dto.powerConsumption);
    if (dto.location) sanitizedDto.location = sanitizeString(dto.location);
    if (dto.description) sanitizedDto.description = sanitizeString(dto.description);

    return apiRequest<RoboticArm>(`/robotic-arms/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(sanitizedDto),
    });
  },

  /**
   * Get robotic arms by status
   */
  async getByStatus(status: ArmStatus): Promise<ApiResponse<RoboticArm[]>> {
    return apiRequest<RoboticArm[]>(`/robotic-arms/status/${status}`, {
      method: 'GET',
    });
  },

  /**
   * Get robotic arms by location
   */
  async getByLocation(location: string): Promise<ApiResponse<RoboticArm[]>> {
    const sanitizedLocation = encodeURIComponent(sanitizeString(location));
    return apiRequest<RoboticArm[]>(`/robotic-arms/location/${sanitizedLocation}`, {
      method: 'GET',
    });
  },

  /**
   * Delete a robotic arm by ID
   */
  async delete(id: string): Promise<ApiResponse<void>> {
    return apiRequest<void>(`/robotic-arms/${id}`, {
      method: 'DELETE',
    });
  },

  /**
   * Create a new robotic arm with servo motors
   */
  async createWithServoMotors(data: any): Promise<ApiResponse<RoboticArm>> {
    return apiRequest<RoboticArm>('/robotic-arms', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  },
};

/**
 * Client-side validation helper
 */
export const validateCreateDto = (dto: CreateRoboticArmDto): string[] => {
  const errors: string[] = [];

  // Name validation
  if (!dto.name || dto.name.trim().length < 3 || dto.name.trim().length > 100) {
    errors.push('Name must be between 3 and 100 characters');
  }

  // Model validation
  if (!dto.model || dto.model.trim().length < 2 || dto.model.trim().length > 100) {
    errors.push('Model must be between 2 and 100 characters');
  }

  // Manufacturer validation
  if (!dto.manufacturer || dto.manufacturer.trim().length < 2 || dto.manufacturer.trim().length > 100) {
    errors.push('Manufacturer must be between 2 and 100 characters');
  }

  // Serial number validation
  if (!dto.serialNumber || !/^[A-Z0-9-]+$/.test(dto.serialNumber.toUpperCase())) {
    errors.push('Serial number must contain only uppercase letters, numbers, and hyphens');
  }

  // Installation date validation
  if (!dto.installationDate) {
    errors.push('Installation date is required');
  }

  // Numeric validations
  if (dto.maxReach < 0 || dto.maxReach > 10000) {
    errors.push('Max reach must be between 0 and 10000 mm');
  }

  if (dto.payload < 0 || dto.payload > 5000) {
    errors.push('Payload must be between 0 and 5000 kg');
  }

  if (dto.repeatability < 0 || dto.repeatability > 10) {
    errors.push('Repeatability must be between 0 and 10 mm');
  }

  if (dto.voltage < 0 || dto.voltage > 1000) {
    errors.push('Voltage must be between 0 and 1000 V');
  }

  if (dto.powerConsumption < 0 || dto.powerConsumption > 100000) {
    errors.push('Power consumption must be between 0 and 100000 W');
  }

  // Location validation
  if (!dto.location || dto.location.trim().length < 2 || dto.location.trim().length > 200) {
    errors.push('Location must be between 2 and 200 characters');
  }

  // IP rating validation (if provided)
  if (dto.ipRating && !/^IP\d{2}$/.test(dto.ipRating.toUpperCase())) {
    errors.push('IP rating must be in format IP## (e.g., IP65)');
  }

  return errors;
};

/**
 * Create a new robotic arm with servo motors
 * @param data - Robotic arm data with nested servo motors
 * @returns Created robotic arm with servo motors
 */
const createWithServoMotors = async (data: any): Promise<ApiResponse<RoboticArm>> => {
  return apiRequest<RoboticArm>('/robotic-arms', {
    method: 'POST',
    body: JSON.stringify(data),
  });
};
