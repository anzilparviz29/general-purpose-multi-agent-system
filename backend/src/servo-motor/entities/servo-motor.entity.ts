import { ServoMotor } from '@prisma/client';

/**
 * Entity class for ServoMotor
 * Represents the servo motor data structure
 */
export class ServoMotorEntity implements ServoMotor {
  id: string;
  motorId: string;
  motorName: string;
  roboticArmId: string;
  jointPosition: string;
  model: string;
  manufacturer: string | null;
  maxTorque: number | null;
  maxSpeed: number | null;
  ratedVoltage: string | null;
  ratedCurrent: string | null;
  encoderResolution: string | null;
  gearRatio: string | null;
  serialNumber: string | null;
  installationDate: Date | null;
  notes: string | null;
  createdAt: Date;
  updatedAt: Date;
}
