-- AlterTable
ALTER TABLE "ServoMotor" ADD COLUMN     "carbonIntensityRegion" TEXT DEFAULT 'US_AVERAGE',
ADD COLUMN     "lastCarbonCalculationAt" TIMESTAMP(3),
ADD COLUMN     "totalCarbonFootprintKg" DOUBLE PRECISION DEFAULT 0;

-- CreateIndex
CREATE INDEX "ServoMotor_lastCarbonCalculationAt_idx" ON "ServoMotor"("lastCarbonCalculationAt");

-- CreateIndex
CREATE INDEX "ServoMotor_carbonIntensityRegion_idx" ON "ServoMotor"("carbonIntensityRegion");
