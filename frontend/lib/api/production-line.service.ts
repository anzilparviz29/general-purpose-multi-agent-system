/**
 * Production Line API Service
 * Implements secure API calls with proper error handling, input sanitization,
 * and best practices for Next.js frontend-backend communication
 */

import {
  CreateProductionLineDto,
  UpdateProductionLineDto,
  ProductionLine,
  ApiResponse,
  ApiError,
  LineStatus,
} from '@/lib/types/production-line';

/**
 * Get API base URL from environment with fallback
 */
const getApiBaseUrl = (): string => {
  return process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001';
};

/**
 * Custom error class for API errors
 */
export class ProductionLineApiError extends Error {
  constructor(
    message: string,
    public statusCode: number,
    public errors?: string[]
  ) {
    super(message);
    this.name = 'ProductionLineApiError';
  }
}

/**
 * Sanitize string input to prevent XSS attacks
 */
const sanitizeString = (input: string): string => {
  return input
    .trim()
    .replace(/[<>]/g, '') // Remove potential HTML tags
    .substring(0, 2000); // Limit length
};

/**
 * Sanitize CreateProductionLineDto input
 */
const sanitizeCreateDto = (dto: CreateProductionLineDto): CreateProductionLineDto => {
  return {
    lineId: sanitizeString(dto.lineId).toLowerCase(),
    lineName: sanitizeString(dto.lineName),
    lineType: sanitizeString(dto.lineType),
    status: dto.status,
    location: sanitizeString(dto.location),
    targetOutput: Number(dto.targetOutput),
    currentOutput: dto.currentOutput !== undefined ? Number(dto.currentOutput) : undefined,
    efficiency: dto.efficiency !== undefined ? Number(dto.efficiency) : undefined,
    numberOfStations: dto.numberOfStations !== undefined ? Number(dto.numberOfStations) : undefined,
    shiftSchedule: dto.shiftSchedule ? sanitizeString(dto.shiftSchedule) : undefined,
    supervisor: dto.supervisor ? sanitizeString(dto.supervisor) : undefined,
    commissionDate: dto.commissionDate,
    specifications: dto.specifications ? sanitizeString(dto.specifications) : undefined,
  };
};

/**
 * Sanitize UpdateProductionLineDto input
 */
const sanitizeUpdateDto = (dto: UpdateProductionLineDto): UpdateProductionLineDto => {
  const sanitized: UpdateProductionLineDto = {};

  if (dto.lineId !== undefined) sanitized.lineId = sanitizeString(dto.lineId).toLowerCase();
  if (dto.lineName !== undefined) sanitized.lineName = sanitizeString(dto.lineName);
  if (dto.lineType !== undefined) sanitized.lineType = sanitizeString(dto.lineType);
  if (dto.status !== undefined) sanitized.status = dto.status;
  if (dto.location !== undefined) sanitized.location = sanitizeString(dto.location);
  if (dto.targetOutput !== undefined) sanitized.targetOutput = Number(dto.targetOutput);
  if (dto.currentOutput !== undefined) sanitized.currentOutput = Number(dto.currentOutput);
  if (dto.efficiency !== undefined) sanitized.efficiency = Number(dto.efficiency);
  if (dto.numberOfStations !== undefined) sanitized.numberOfStations = Number(dto.numberOfStations);
  if (dto.shiftSchedule !== undefined) sanitized.shiftSchedule = sanitizeString(dto.shiftSchedule);
  if (dto.supervisor !== undefined) sanitized.supervisor = sanitizeString(dto.supervisor);
  if (dto.commissionDate !== undefined) sanitized.commissionDate = dto.commissionDate;
  if (dto.specifications !== undefined) sanitized.specifications = sanitizeString(dto.specifications);

  return sanitized;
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
      throw new ProductionLineApiError(
        'Invalid response format from server',
        response.status
      );
    }

    const data: ApiResponse<T> = await response.json();

    // Check if request was successful
    if (!response.ok) {
      const errorMessage = data.error?.message || 'Request failed';
      throw new ProductionLineApiError(
        Array.isArray(errorMessage) ? errorMessage.join(', ') : errorMessage,
        response.status,
        Array.isArray(errorMessage) ? errorMessage : [errorMessage]
      );
    }

    return data;
  } catch (error) {
    // Handle network errors
    if (error instanceof ProductionLineApiError) {
      throw error;
    }

    // Generic error
    throw new ProductionLineApiError(
      error instanceof Error ? error.message : 'Network error occurred',
      0
    );
  }
}

/**
 * Production Line API Service
 */
export const productionLineService = {
  /**
   * Create a new production line
   */
  async create(dto: CreateProductionLineDto): Promise<ApiResponse<ProductionLine>> {
    try {
      const sanitizedDto = sanitizeCreateDto(dto);
      return await apiRequest<ProductionLine>('/production-lines', {
        method: 'POST',
        body: JSON.stringify(sanitizedDto),
      });
    } catch (error) {
      if (error instanceof ProductionLineApiError) {
        return {
          success: false,
          data: null,
          error: {
            message: error.message,
            statusCode: error.statusCode,
          },
        };
      }
      return {
        success: false,
        data: null,
        error: {
          message: 'Failed to create production line',
        },
      };
    }
  },

  /**
   * Get all production lines
   */
  async getAll(): Promise<ApiResponse<ProductionLine[]>> {
    try {
      return await apiRequest<ProductionLine[]>('/production-lines', {
        method: 'GET',
      });
    } catch (error) {
      if (error instanceof ProductionLineApiError) {
        return {
          success: false,
          data: null,
          error: {
            message: error.message,
            statusCode: error.statusCode,
          },
        };
      }
      return {
        success: false,
        data: null,
        error: {
          message: 'Failed to fetch production lines',
        },
      };
    }
  },

  /**
   * Get a production line by ID
   */
  async getById(id: string): Promise<ApiResponse<ProductionLine>> {
    try {
      const sanitizedId = sanitizeString(id);
      return await apiRequest<ProductionLine>(`/production-lines/${sanitizedId}`, {
        method: 'GET',
      });
    } catch (error) {
      if (error instanceof ProductionLineApiError) {
        return {
          success: false,
          data: null,
          error: {
            message: error.message,
            statusCode: error.statusCode,
          },
        };
      }
      return {
        success: false,
        data: null,
        error: {
          message: 'Failed to fetch production line',
        },
      };
    }
  },

  /**
   * Get a production line by lineId
   */
  async getByLineId(lineId: string): Promise<ApiResponse<ProductionLine>> {
    try {
      const sanitizedLineId = sanitizeString(lineId);
      return await apiRequest<ProductionLine>(`/production-lines/by-line-id/${sanitizedLineId}`, {
        method: 'GET',
      });
    } catch (error) {
      if (error instanceof ProductionLineApiError) {
        return {
          success: false,
          data: null,
          error: {
            message: error.message,
            statusCode: error.statusCode,
          },
        };
      }
      return {
        success: false,
        data: null,
        error: {
          message: 'Failed to fetch production line',
        },
      };
    }
  },

  /**
   * Update a production line
   */
  async update(id: string, dto: UpdateProductionLineDto): Promise<ApiResponse<ProductionLine>> {
    try {
      const sanitizedId = sanitizeString(id);
      const sanitizedDto = sanitizeUpdateDto(dto);
      return await apiRequest<ProductionLine>(`/production-lines/${sanitizedId}`, {
        method: 'PATCH',
        body: JSON.stringify(sanitizedDto),
      });
    } catch (error) {
      if (error instanceof ProductionLineApiError) {
        return {
          success: false,
          data: null,
          error: {
            message: error.message,
            statusCode: error.statusCode,
          },
        };
      }
      return {
        success: false,
        data: null,
        error: {
          message: 'Failed to update production line',
        },
      };
    }
  },

  /**
   * Delete a production line
   */
  async delete(id: string): Promise<ApiResponse<ProductionLine>> {
    try {
      const sanitizedId = sanitizeString(id);
      return await apiRequest<ProductionLine>(`/production-lines/${sanitizedId}`, {
        method: 'DELETE',
      });
    } catch (error) {
      if (error instanceof ProductionLineApiError) {
        return {
          success: false,
          data: null,
          error: {
            message: error.message,
            statusCode: error.statusCode,
          },
        };
      }
      return {
        success: false,
        data: null,
        error: {
          message: 'Failed to delete production line',
        },
      };
    }
  },

  /**
   * Get production lines by status
   */
  async getByStatus(status: LineStatus): Promise<ApiResponse<ProductionLine[]>> {
    try {
      return await apiRequest<ProductionLine[]>(`/production-lines?status=${status}`, {
        method: 'GET',
      });
    } catch (error) {
      if (error instanceof ProductionLineApiError) {
        return {
          success: false,
          data: null,
          error: {
            message: error.message,
            statusCode: error.statusCode,
          },
        };
      }
      return {
        success: false,
        data: null,
        error: {
          message: 'Failed to fetch production lines',
        },
      };
    }
  },

  /**
   * Get production lines by type
   */
  async getByType(lineType: string): Promise<ApiResponse<ProductionLine[]>> {
    try {
      const sanitizedType = sanitizeString(lineType);
      return await apiRequest<ProductionLine[]>(`/production-lines?lineType=${encodeURIComponent(sanitizedType)}`, {
        method: 'GET',
      });
    } catch (error) {
      if (error instanceof ProductionLineApiError) {
        return {
          success: false,
          data: null,
          error: {
            message: error.message,
            statusCode: error.statusCode,
          },
        };
      }
      return {
        success: false,
        data: null,
        error: {
          message: 'Failed to fetch production lines',
        },
      };
    }
  },

  /**
   * Assign robotic arms to a production line
   */
  async assignRoboticArms(
    productionLineId: string,
    roboticArmIds: string[]
  ): Promise<ApiResponse<ProductionLine>> {
    try {
      return await apiRequest<ProductionLine>(
        `/production-lines/${encodeURIComponent(productionLineId)}/robotic-arms`,
        {
          method: 'POST',
          body: JSON.stringify({ roboticArmIds }),
        }
      );
    } catch (error) {
      if (error instanceof ProductionLineApiError) {
        return {
          success: false,
          data: null,
          error: {
            message: error.message,
            statusCode: error.statusCode,
          },
        };
      }
      return {
        success: false,
        data: null,
        error: {
          message: 'Failed to assign robotic arms',
        },
      };
    }
  },

  /**
   * Unassign robotic arms from a production line
   */
  async unassignRoboticArms(
    productionLineId: string,
    roboticArmIds: string[]
  ): Promise<ApiResponse<ProductionLine>> {
    try {
      return await apiRequest<ProductionLine>(
        `/production-lines/${encodeURIComponent(productionLineId)}/robotic-arms`,
        {
          method: 'DELETE',
          body: JSON.stringify({ roboticArmIds }),
        }
      );
    } catch (error) {
      if (error instanceof ProductionLineApiError) {
        return {
          success: false,
          data: null,
          error: {
            message: error.message,
            statusCode: error.statusCode,
          },
        };
      }
      return {
        success: false,
        data: null,
        error: {
          message: 'Failed to unassign robotic arms',
        },
      };
    }
  },

  /**
   * Update the order of robotic arms in a production line
   */
  async updateRoboticArmsOrder(
    productionLineId: string,
    roboticArms: Array<{ id: string; sortOrder: number }>
  ): Promise<ApiResponse<ProductionLine>> {
    try {
      return await apiRequest<ProductionLine>(
        `/production-lines/${encodeURIComponent(productionLineId)}/robotic-arms/order`,
        {
          method: 'PATCH',
          body: JSON.stringify({ roboticArms }),
        }
      );
    } catch (error) {
      if (error instanceof ProductionLineApiError) {
        return {
          success: false,
          data: null,
          error: {
            message: error.message,
            statusCode: error.statusCode,
          },
        };
      }
      return {
        success: false,
        data: null,
        error: {
          message: 'Failed to update robotic arms order',
        },
      };
    }
  },
};
