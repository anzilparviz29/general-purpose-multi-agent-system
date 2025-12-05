/**
 * TypeScript types for Robotic Arm API
 * Matches backend DTOs and entities
 */

/**
 * Enum representing the operational status of a robotic arm
 * Must match backend ArmStatus enum
 */
export enum ArmStatus {
  ONLINE = 'ONLINE',
  OFFLINE = 'OFFLINE',
  MAINTENANCE = 'MAINTENANCE',
  ERROR = 'ERROR',
}

/**
 * Data Transfer Object for creating a new robotic arm
 * Matches CreateRoboticArmDto from backend
 */
export interface CreateRoboticArmDto {
  name: string;
  model: string;
  manufacturer: string;
  serialNumber: string;
  status?: ArmStatus;
  installationDate: string; // ISO 8601 date string
  lastMaintenanceAt?: string; // ISO 8601 date string
  operationalHours?: number;
  maxReach: number;
  payload: number;
  repeatability: number;
  ipRating?: string;
  voltage: number;
  powerConsumption: number;
  location: string;
  description?: string;
}

/**
 * Data Transfer Object for updating a robotic arm
 * All fields are optional (PartialType)
 */
export interface UpdateRoboticArmDto {
  name?: string;
  model?: string;
  manufacturer?: string;
  serialNumber?: string;
  status?: ArmStatus;
  installationDate?: string;
  lastMaintenanceAt?: string;
  operationalHours?: number;
  maxReach?: number;
  payload?: number;
  repeatability?: number;
  ipRating?: string;
  voltage?: number;
  powerConsumption?: number;
  location?: string;
  description?: string;
}

/**
 * Robotic Arm Entity (response from backend)
 */
export interface RoboticArm {
  id: string;
  name: string;
  model: string;
  manufacturer: string;
  serialNumber: string;
  status: ArmStatus;
  installationDate: Date | string;
  lastMaintenanceAt: Date | string | null;
  operationalHours: number;
  maxReach: number;
  payload: number;
  repeatability: number;
  ipRating: string | null;
  voltage: number;
  powerConsumption: number;
  location: string;
  description: string | null;
  productionLineId: string | null;
  createdAt: Date | string;
  updatedAt: Date | string;
}

/**
 * API Error Response
 */
export interface ApiError {
  message: string | string[];
  error: string;
  statusCode: number;
}

/**
 * API Success Response wrapper
 */
export interface ApiResponse<T> {
  data?: T;
  error?: ApiError;
  success: boolean;
}

/**
 * Form validation constraints matching backend validators
 */
export const RoboticArmValidation = {
  name: {
    minLength: 3,
    maxLength: 100,
  },
  model: {
    minLength: 2,
    maxLength: 100,
  },
  manufacturer: {
    minLength: 2,
    maxLength: 100,
  },
  serialNumber: {
    pattern: /^[A-Z0-9-]+$/,
    message: 'Serial number must contain only uppercase letters, numbers, and hyphens',
  },
  maxReach: {
    min: 0,
    max: 10000,
  },
  payload: {
    min: 0,
    max: 5000,
  },
  repeatability: {
    min: 0,
    max: 10,
  },
  ipRating: {
    pattern: /^IP\d{2}$/,
    message: 'IP rating must be in format IP## (e.g., IP65)',
  },
  voltage: {
    min: 0,
    max: 1000,
  },
  powerConsumption: {
    min: 0,
    max: 100000,
  },
  location: {
    minLength: 2,
    maxLength: 200,
  },
  description: {
    maxLength: 1000,
  },
  operationalHours: {
    min: 0,
  },
} as const;
