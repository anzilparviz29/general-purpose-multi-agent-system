-- AlterTable
ALTER TABLE "ServoMotor" ADD COLUMN     "criticalityLevel" TEXT,
ADD COLUMN     "digitalTwinId" TEXT,
ADD COLUMN     "dutyCycle" TEXT,
ADD COLUMN     "environmentalProfile" TEXT,
ADD COLUMN     "expectedLifespanHours" INTEGER,
ADD COLUMN     "firmwareVersion" TEXT,
ADD COLUMN     "lastMaintenanceDate" TIMESTAMP(3),
ADD COLUMN     "lubricationIntervalHours" INTEGER,
ADD COLUMN     "maintenanceIntervalHours" INTEGER,
ADD COLUMN     "maxContinuousLoad" DOUBLE PRECISION,
ADD COLUMN     "operatingTempMax" DOUBLE PRECISION,
ADD COLUMN     "operatingTempMin" DOUBLE PRECISION,
ADD COLUMN     "sensorPackageType" TEXT,
ADD COLUMN     "vibrationThreshold" DOUBLE PRECISION,
ADD COLUMN     "warrantyExpiryDate" TIMESTAMP(3);

-- CreateIndex
CREATE INDEX "ServoMotor_criticalityLevel_idx" ON "ServoMotor"("criticalityLevel");
