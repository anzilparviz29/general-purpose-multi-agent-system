/**
 * Servo Motor Data Transfer Objects
 * Type definitions for API requests and responses
 */

export interface ServoMotor {
  id: string;
  motorId: string;
  motorName: string;
  roboticArmId: string;
  jointPosition: string;
  model: string;
  manufacturer?: string;
  maxTorque?: number;
  maxSpeed?: number;
  ratedVoltage?: string;
  ratedCurrent?: string;
  encoderResolution?: string;
  gearRatio?: string;
  serialNumber?: string;
  installationDate?: string;
  notes?: string;
  createdAt: string;
  updatedAt: string;
  roboticArm?: {
    id: string;
    name: string;
    model: string;
    manufacturer?: string;
  };
}

export interface CreateServoMotorDto {
  motorId: string;
  motorName: string;
  roboticArmId: string;
  jointPosition: string;
  model: string;
  manufacturer?: string;
  maxTorque?: number;
  maxSpeed?: number;
  ratedVoltage?: string;
  ratedCurrent?: string;
  encoderResolution?: string;
  gearRatio?: string;
  serialNumber?: string;
  installationDate?: string;
  notes?: string;
}

export interface UpdateServoMotorDto extends Partial<CreateServoMotorDto> {}

export interface ServoMotorListResponse {
  success: boolean;
  data: ServoMotor[];
  count: number;
}

export interface ServoMotorResponse {
  success: boolean;
  data: ServoMotor;
  message?: string;
}

export interface DeleteServoMotorResponse {
  success: boolean;
  message: string;
}
