/**
 * Carbon footprint calculation utilities
 * Based on power consumption and carbon intensity factors
 * Updated to work with backend carbon footprint service
 */

import type { 
  CarbonFootprintSummary, 
  RoboticArmCarbonFootprint 
} from '../api/carbon-footprint.service';

/**
 * Average carbon intensity factors by region (kg CO2 per kWh)
 * These values are synchronized with the backend service
 */
export const CARBON_INTENSITY_FACTORS = {
  US_AVERAGE: 0.417, // kg CO2/kWh - US average
  EU_AVERAGE: 0.255, // kg CO2/kWh - EU average
  CHINA: 0.555, // kg CO2/kWh
  INDIA: 0.708, // kg CO2/kWh
  AUSTRALIA: 0.646, // kg CO2/kWh
  JAPAN: 0.469, // kg CO2/kWh
  UK: 0.233, // kg CO2/kWh
  CANADA: 0.130, // kg CO2/kWh
  BRAZIL: 0.074, // kg CO2/kWh
  FRANCE: 0.057, // kg CO2/kWh (nuclear heavy)
  DEFAULT: 0.417, // Default to US average
} as const;

/**
 * Calculate carbon footprint from power consumption
 * @param powerWatts - Power consumption in Watts
 * @param durationHours - Duration in hours
 * @param carbonIntensity - Carbon intensity factor (kg CO2/kWh)
 * @returns Carbon footprint in kg CO2
 */
export function calculateCarbonFootprint(
  powerWatts: number,
  durationHours: number,
  carbonIntensity: number = CARBON_INTENSITY_FACTORS.DEFAULT
): number {
  // Convert watts to kilowatts
  const powerKW = powerWatts / 1000;
  
  // Energy consumed in kWh
  const energyKWh = powerKW * durationHours;
  
  // Carbon footprint in kg CO2
  const carbonKg = energyKWh * carbonIntensity;
  
  return carbonKg;
}

/**
 * Calculate average power consumption from telemetry data
 * @param telemetryData - Array of telemetry readings with power data
 * @returns Average power in Watts
 */
export function calculateAveragePower(
  telemetryData: Array<{ power: number }>
): number {
  if (telemetryData.length === 0) return 0;
  
  const totalPower = telemetryData.reduce((sum, data) => sum + data.power, 0);
  return totalPower / telemetryData.length;
}

/**
 * Calculate energy consumption over a time period
 * @param averagePowerWatts - Average power consumption in Watts
 * @param durationHours - Duration in hours
 * @returns Energy consumption in kWh
 */
export function calculateEnergyConsumption(
  averagePowerWatts: number,
  durationHours: number
): number {
  return (averagePowerWatts / 1000) * durationHours;
}

/**
 * Format carbon footprint for display
 * @param carbonKg - Carbon footprint in kg CO2
 * @returns Formatted string with appropriate unit
 */
export function formatCarbonFootprint(carbonKg: number): string {
  if (carbonKg < 1) {
    return `${(carbonKg * 1000).toFixed(0)} g CO₂`;
  } else if (carbonKg < 1000) {
    return `${carbonKg.toFixed(2)} kg CO₂`;
  } else {
    return `${(carbonKg / 1000).toFixed(2)} tonnes CO₂`;
  }
}

/**
 * Calculate daily carbon footprint estimate
 * @param averagePowerWatts - Average power consumption in Watts
 * @param operationalHoursPerDay - Hours of operation per day (default 24)
 * @param carbonIntensity - Carbon intensity factor
 * @returns Daily carbon footprint in kg CO2
 */
export function calculateDailyCarbonFootprint(
  averagePowerWatts: number,
  operationalHoursPerDay: number = 24,
  carbonIntensity: number = CARBON_INTENSITY_FACTORS.DEFAULT
): number {
  return calculateCarbonFootprint(
    averagePowerWatts,
    operationalHoursPerDay,
    carbonIntensity
  );
}

/**
 * Calculate annual carbon footprint estimate
 * @param averagePowerWatts - Average power consumption in Watts
 * @param operationalHoursPerDay - Hours of operation per day
 * @param carbonIntensity - Carbon intensity factor
 * @returns Annual carbon footprint in kg CO2
 */
export function calculateAnnualCarbonFootprint(
  averagePowerWatts: number,
  operationalHoursPerDay: number = 24,
  carbonIntensity: number = CARBON_INTENSITY_FACTORS.DEFAULT
): number {
  const dailyFootprint = calculateDailyCarbonFootprint(
    averagePowerWatts,
    operationalHoursPerDay,
    carbonIntensity
  );
  return dailyFootprint * 365;
}

/**
 * Calculate carbon footprint cost (approximate)
 * @param carbonKg - Carbon footprint in kg CO2
 * @param costPerTonne - Cost per tonne of CO2 (default $50/tonne)
 * @returns Estimated cost in USD
 */
export function calculateCarbonCost(
  carbonKg: number,
  costPerTonne: number = 50
): number {
  const carbonTonnes = carbonKg / 1000;
  return carbonTonnes * costPerTonne;
}

/**
 * Calculate projected annual carbon footprint based on current rate
 * @param carbonFootprintSummary - Carbon footprint summary from backend
 * @returns Projected annual carbon footprint in kg CO2
 */
export function calculateProjectedAnnualFootprint(
  carbonFootprintSummary: CarbonFootprintSummary
): number {
  return carbonFootprintSummary.dailyAverageKg * 365;
}

/**
 * Calculate carbon intensity efficiency score (lower is better)
 * @param carbonFootprintKg - Carbon footprint in kg CO2
 * @param energyConsumedKWh - Energy consumed in kWh
 * @returns Carbon intensity in kg CO2/kWh
 */
export function calculateCarbonIntensity(
  carbonFootprintKg: number,
  energyConsumedKWh: number
): number {
  if (energyConsumedKWh === 0) return 0;
  return carbonFootprintKg / energyConsumedKWh;
}

/**
 * Calculate carbon footprint reduction potential
 * @param currentRegion - Current carbon intensity region
 * @param targetRegion - Target carbon intensity region
 * @param energyConsumedKWh - Energy consumed in kWh
 * @returns Potential reduction in kg CO2
 */
export function calculateCarbonReductionPotential(
  currentRegion: keyof typeof CARBON_INTENSITY_FACTORS,
  targetRegion: keyof typeof CARBON_INTENSITY_FACTORS,
  energyConsumedKWh: number
): number {
  const currentFactor = CARBON_INTENSITY_FACTORS[currentRegion] || CARBON_INTENSITY_FACTORS.DEFAULT;
  const targetFactor = CARBON_INTENSITY_FACTORS[targetRegion] || CARBON_INTENSITY_FACTORS.DEFAULT;
  const reduction = (currentFactor - targetFactor) * energyConsumedKWh;
  return Math.max(0, reduction); // Only positive reductions
}

/**
 * Get carbon footprint trend indicator
 * @param summary - Carbon footprint summary
 * @returns Trend indicator object
 */
export function getCarbonFootprintTrend(
  summary: CarbonFootprintSummary
): {
  status: 'excellent' | 'good' | 'moderate' | 'high' | 'critical';
  color: string;
  message: string;
} {
  const dailyKg = summary.dailyAverageKg;
  
  if (dailyKg < 0.1) {
    return {
      status: 'excellent',
      color: '#22c55e',
      message: 'Very low carbon footprint'
    };
  } else if (dailyKg < 0.5) {
    return {
      status: 'good',
      color: '#84cc16',
      message: 'Low carbon footprint'
    };
  } else if (dailyKg < 2.0) {
    return {
      status: 'moderate',
      color: '#eab308',
      message: 'Moderate carbon footprint'
    };
  } else if (dailyKg < 5.0) {
    return {
      status: 'high',
      color: '#f97316',
      message: 'High carbon footprint - consider optimization'
    };
  } else {
    return {
      status: 'critical',
      color: '#ef4444',
      message: 'Critical carbon footprint - optimization required'
    };
  }
}

/**
 * Compare carbon footprints of multiple servo motors
 * @param summaries - Array of carbon footprint summaries
 * @returns Comparison analysis
 */
export function compareServoMotorCarbonFootprints(
  summaries: CarbonFootprintSummary[]
): {
  bestPerformer: CarbonFootprintSummary | null;
  worstPerformer: CarbonFootprintSummary | null;
  averageDaily: number;
  totalFootprint: number;
  rankings: Array<CarbonFootprintSummary & { rank: number }>;
} {
  if (summaries.length === 0) {
    return {
      bestPerformer: null,
      worstPerformer: null,
      averageDaily: 0,
      totalFootprint: 0,
      rankings: []
    };
  }

  const sorted = [...summaries].sort((a, b) => a.dailyAverageKg - b.dailyAverageKg);
  const totalFootprint = summaries.reduce((sum, s) => sum + s.totalCarbonFootprintKg, 0);
  const averageDaily = summaries.reduce((sum, s) => sum + s.dailyAverageKg, 0) / summaries.length;

  const rankings = sorted.map((summary, index) => ({
    ...summary,
    rank: index + 1
  }));

  return {
    bestPerformer: sorted[0],
    worstPerformer: sorted[sorted.length - 1],
    averageDaily,
    totalFootprint,
    rankings
  };
}

/**
 * Generate carbon footprint insights for a robotic arm
 * @param armData - Robotic arm carbon footprint data
 * @returns Array of insight messages
 */
export function generateCarbonFootprintInsights(
  armData: RoboticArmCarbonFootprint
): string[] {
  const insights: string[] = [];
  
  if (armData.servoCount === 0) {
    return ['No servo motors found for analysis.'];
  }

  const comparison = compareServoMotorCarbonFootprints(
    armData.servoMotors.map(servo => ({
      servoMotorId: servo.id,
      motorName: servo.motorName,
      totalCarbonFootprintKg: servo.carbonFootprintKg,
      dailyAverageKg: servo.carbonFootprintKg / 30, // Rough daily estimate
      lastCalculationAt: servo.lastCalculationAt,
      carbonIntensityRegion: servo.region,
      formattedTotal: servo.formatted
    }))
  );

  // Performance insights
  if (comparison.bestPerformer && comparison.worstPerformer) {
    const ratio = comparison.worstPerformer.totalCarbonFootprintKg / comparison.bestPerformer.totalCarbonFootprintKg;
    if (ratio > 2) {
      insights.push(
        `${comparison.worstPerformer.motorName} produces ${ratio.toFixed(1)}x more carbon than ${comparison.bestPerformer.motorName}. Consider maintenance or optimization.`
      );
    }
  }

  // Total footprint assessment
  if (armData.totalCarbonFootprintKg > 100) {
    insights.push('High cumulative carbon footprint detected. Consider implementing energy efficiency measures.');
  } else if (armData.totalCarbonFootprintKg < 10) {
    insights.push('Excellent carbon performance. This robotic arm is operating efficiently.');
  }

  // Regional optimization
  const regions = new Set(armData.servoMotors.map(s => s.region).filter(Boolean));
  if (regions.size > 1) {
    insights.push('Multiple carbon intensity regions detected. Standardizing to the cleanest region could reduce footprint.');
  }

  return insights.length > 0 ? insights : ['No specific insights available at this time.'];
}
