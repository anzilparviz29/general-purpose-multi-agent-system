// Simple wrapper functions for telemetry page compatibility

import { servoMotorService } from './servo-motor.service'
import { telemetryService } from './telemetry.service'

export async function getAllServoMotors() {
  const response = await servoMotorService.getAll()
  if (!response.success || !response.data) {
    throw new Error('Failed to fetch servo motors')
  }
  return response.data
}

export async function getTelemetryByServoMotor(servoMotorId: string, limit: number = 100) {
  return await telemetryService.getByServoMotor(servoMotorId, limit)
}