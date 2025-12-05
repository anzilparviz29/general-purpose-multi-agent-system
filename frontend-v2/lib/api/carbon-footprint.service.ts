// Carbon footprint API service for frontend
const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL || 'http://localhost:3001';

export interface CarbonFootprintSummary {
  servoMotorId: string;
  motorName: string;
  totalCarbonFootprintKg: number;
  dailyAverageKg: number;
  lastCalculationAt: string | null;
  carbonIntensityRegion: string | null;
  formattedTotal: string;
}

export interface RoboticArmCarbonFootprint {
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
    lastCalculationAt: string | null;
    region: string | null;
  }>;
}

export interface CarbonFootprintCalculation {
  energyConsumedKWh: number;
  carbonFootprintKg: number;
  durationHours: number;
  averagePowerWatts: number;
  carbonIntensityFactor: number;
  region: string;
  calculatedAt: string;
}

export interface TelemetryWithCarbonFootprint {
  telemetryData: any;
  carbonFootprint?: CarbonFootprintCalculation;
}

/**
 * Get carbon footprint summary for a specific servo motor
 */
export async function getCarbonFootprintSummary(
  servoMotorId: string
): Promise<CarbonFootprintSummary | null> {
  try {
    const response = await fetch(
      `${API_BASE_URL}/servo-motors/${servoMotorId}/carbon-footprint`,
      {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
        },
      }
    );

    if (!response.ok) {
      if (response.status === 404) {
        return null;
      }
      throw new Error(`Failed to fetch carbon footprint: ${response.statusText}`);
    }

    return await response.json();
  } catch (error) {
    console.error('Error fetching carbon footprint summary:', error);
    throw error;
  }
}

/**
 * Get carbon footprint for all servo motors in a robotic arm
 */
export async function getRoboticArmCarbonFootprint(
  roboticArmId: string
): Promise<RoboticArmCarbonFootprint | null> {
  try {
    const response = await fetch(
      `${API_BASE_URL}/robotic-arms/${roboticArmId}/carbon-footprint`,
      {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
        },
      }
    );

    if (!response.ok) {
      if (response.status === 404) {
        return null;
      }
      throw new Error(`Failed to fetch robotic arm carbon footprint: ${response.statusText}`);
    }

    return await response.json();
  } catch (error) {
    console.error('Error fetching robotic arm carbon footprint:', error);
    throw error;
  }
}

/**
 * Update carbon intensity region for a servo motor
 */
export async function updateCarbonIntensityRegion(
  servoMotorId: string,
  region: string
): Promise<void> {
  try {
    const response = await fetch(
      `${API_BASE_URL}/servo-motors/${servoMotorId}/carbon-intensity-region`,
      {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ region }),
      }
    );

    if (!response.ok) {
      throw new Error(`Failed to update carbon intensity region: ${response.statusText}`);
    }
  } catch (error) {
    console.error('Error updating carbon intensity region:', error);
    throw error;
  }
}

/**
 * Create telemetry data with carbon footprint calculation
 */
export async function createTelemetryWithCarbonFootprint(
  telemetryData: {
    servoMotorId: string;
    speed: number;
    vibration: number;
    temperature: number;
    current: number;
    voltage: number;
    power: number;
  }
): Promise<TelemetryWithCarbonFootprint> {
  try {
    const response = await fetch(
      `${API_BASE_URL}/telemetry/with-carbon-footprint`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(telemetryData),
      }
    );

    if (!response.ok) {
      throw new Error(`Failed to create telemetry with carbon footprint: ${response.statusText}`);
    }

    return await response.json();
  } catch (error) {
    console.error('Error creating telemetry with carbon footprint:', error);
    throw error;
  }
}

/**
 * Get available carbon intensity regions
 */
export function getCarbonIntensityRegions(): Array<{ value: string; label: string; factor: number }> {
  return [
    { value: 'US_AVERAGE', label: 'United States (Average)', factor: 0.417 },
    { value: 'EU_AVERAGE', label: 'European Union (Average)', factor: 0.255 },
    { value: 'CHINA', label: 'China', factor: 0.555 },
    { value: 'INDIA', label: 'India', factor: 0.708 },
    { value: 'AUSTRALIA', label: 'Australia', factor: 0.646 },
    { value: 'JAPAN', label: 'Japan', factor: 0.469 },
    { value: 'UK', label: 'United Kingdom', factor: 0.233 },
    { value: 'CANADA', label: 'Canada', factor: 0.130 },
    { value: 'BRAZIL', label: 'Brazil', factor: 0.074 },
    { value: 'FRANCE', label: 'France', factor: 0.057 },
  ];
}