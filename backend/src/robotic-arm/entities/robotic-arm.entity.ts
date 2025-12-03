import { ArmStatus } from '@prisma/client';

/**
 * Entity class representing a Robotic Arm
 * This serves as the response model for API operations
 */
export class RoboticArmEntity {
  id: string;
  name: string;
  model: string;
  manufacturer: string;
  serialNumber: string;
  status: ArmStatus;
  installationDate: Date;
  lastMaintenanceAt: Date | null;
  operationalHours: number;
  maxReach: number;
  payload: number;
  repeatability: number;
  ipRating: string | null;
  voltage: number;
  powerConsumption: number;
  location: string;
  description: string | null;
  createdAt: Date;
  updatedAt: Date;

  constructor(partial: Partial<RoboticArmEntity>) {
    Object.assign(this, partial);
  }
}
