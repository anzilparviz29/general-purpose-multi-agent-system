export class CarbonFootprintSummaryEntity {
  servoMotorId: string;
  motorName: string;
  totalCarbonFootprintKg: number;
  dailyAverageKg: number;
  lastCalculationAt: Date | null;
  carbonIntensityRegion: string | null;
  formattedTotal: string;
}

export class CarbonFootprintCalculationEntity {
  energyConsumedKWh: number;
  carbonFootprintKg: number;
  durationHours: number;
  averagePowerWatts: number;
  carbonIntensityFactor: number;
  region: string;
  calculatedAt: Date;
}

export class RoboticArmCarbonFootprintEntity {
  roboticArmId: string;
  servoCount: number;
  totalCarbonFootprintKg: number;
  averageCarbonFootprintKg: number;
  formattedTotal: string;
  servoMotors: Array<{
    id: string;
    motorName: string;
    jointPosition: string;
    carbonFootprintKg: number;
    formatted: string;
    lastCalculationAt: Date | null;
    region: string | null;
  }>;
}