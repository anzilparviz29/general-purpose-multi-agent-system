/**
 * Carbon footprint calculation utilities
 * Based on power consumption and carbon intensity factors
 */

/**
 * Average carbon intensity factors by region (kg CO2 per kWh)
 * These are simplified averages - actual values vary by location and time
 */
export const CARBON_INTENSITY_FACTORS = {
  US_AVERAGE: 0.417, // kg CO2/kWh - US average
  EU_AVERAGE: 0.255, // kg CO2/kWh - EU average
  CHINA: 0.555, // kg CO2/kWh
  INDIA: 0.708, // kg CO2/kWh
  AUSTRALIA: 0.646, // kg CO2/kWh
  JAPAN: 0.469, // kg CO2/kWh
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
