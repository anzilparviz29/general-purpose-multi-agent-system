-- CreateEnum
CREATE TYPE "ArmStatus" AS ENUM ('ONLINE', 'OFFLINE', 'MAINTENANCE', 'ERROR');

-- CreateEnum
CREATE TYPE "LineStatus" AS ENUM ('ACTIVE', 'OFFLINE', 'MAINTENANCE', 'IDLE');

-- CreateTable
CREATE TABLE "User" (
    "id" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "name" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "User_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "RoboticArm" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "model" TEXT NOT NULL,
    "manufacturer" TEXT NOT NULL,
    "serialNumber" TEXT NOT NULL,
    "status" "ArmStatus" NOT NULL DEFAULT 'OFFLINE',
    "installationDate" TIMESTAMP(3) NOT NULL,
    "lastMaintenanceAt" TIMESTAMP(3),
    "operationalHours" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "maxReach" DOUBLE PRECISION NOT NULL,
    "payload" DOUBLE PRECISION NOT NULL,
    "repeatability" DOUBLE PRECISION NOT NULL,
    "ipRating" TEXT,
    "voltage" DOUBLE PRECISION NOT NULL,
    "powerConsumption" DOUBLE PRECISION NOT NULL,
    "location" TEXT NOT NULL,
    "description" TEXT,
    "productionLineId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "RoboticArm_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ServoMotor" (
    "id" TEXT NOT NULL,
    "motorId" TEXT NOT NULL,
    "motorName" TEXT NOT NULL,
    "roboticArmId" TEXT NOT NULL,
    "jointPosition" TEXT NOT NULL,
    "model" TEXT NOT NULL,
    "manufacturer" TEXT,
    "maxTorque" DOUBLE PRECISION,
    "maxSpeed" INTEGER,
    "ratedVoltage" TEXT,
    "ratedCurrent" TEXT,
    "encoderResolution" TEXT,
    "gearRatio" TEXT,
    "serialNumber" TEXT,
    "installationDate" TIMESTAMP(3),
    "notes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ServoMotor_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "TelemetryData" (
    "id" TEXT NOT NULL,
    "servoMotorId" TEXT NOT NULL,
    "speed" DOUBLE PRECISION NOT NULL,
    "vibration" DOUBLE PRECISION NOT NULL,
    "temperature" DOUBLE PRECISION NOT NULL,
    "timestamp" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "TelemetryData_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ProductionLine" (
    "id" TEXT NOT NULL,
    "lineId" TEXT NOT NULL,
    "lineName" TEXT NOT NULL,
    "lineType" TEXT NOT NULL,
    "status" "LineStatus" NOT NULL DEFAULT 'OFFLINE',
    "location" TEXT NOT NULL,
    "targetOutput" INTEGER NOT NULL,
    "currentOutput" INTEGER NOT NULL DEFAULT 0,
    "efficiency" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "numberOfStations" INTEGER,
    "shiftSchedule" TEXT,
    "supervisor" TEXT,
    "commissionDate" TIMESTAMP(3),
    "specifications" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ProductionLine_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "User_email_key" ON "User"("email");

-- CreateIndex
CREATE UNIQUE INDEX "RoboticArm_name_key" ON "RoboticArm"("name");

-- CreateIndex
CREATE UNIQUE INDEX "RoboticArm_serialNumber_key" ON "RoboticArm"("serialNumber");

-- CreateIndex
CREATE INDEX "RoboticArm_status_idx" ON "RoboticArm"("status");

-- CreateIndex
CREATE INDEX "RoboticArm_location_idx" ON "RoboticArm"("location");

-- CreateIndex
CREATE INDEX "RoboticArm_productionLineId_idx" ON "RoboticArm"("productionLineId");

-- CreateIndex
CREATE UNIQUE INDEX "ServoMotor_motorId_key" ON "ServoMotor"("motorId");

-- CreateIndex
CREATE INDEX "ServoMotor_roboticArmId_idx" ON "ServoMotor"("roboticArmId");

-- CreateIndex
CREATE INDEX "ServoMotor_jointPosition_idx" ON "ServoMotor"("jointPosition");

-- CreateIndex
CREATE UNIQUE INDEX "ServoMotor_roboticArmId_jointPosition_key" ON "ServoMotor"("roboticArmId", "jointPosition");

-- CreateIndex
CREATE INDEX "TelemetryData_servoMotorId_idx" ON "TelemetryData"("servoMotorId");

-- CreateIndex
CREATE INDEX "TelemetryData_timestamp_idx" ON "TelemetryData"("timestamp");

-- CreateIndex
CREATE INDEX "TelemetryData_servoMotorId_timestamp_idx" ON "TelemetryData"("servoMotorId", "timestamp");

-- CreateIndex
CREATE UNIQUE INDEX "ProductionLine_lineId_key" ON "ProductionLine"("lineId");

-- CreateIndex
CREATE INDEX "ProductionLine_status_idx" ON "ProductionLine"("status");

-- CreateIndex
CREATE INDEX "ProductionLine_lineType_idx" ON "ProductionLine"("lineType");

-- CreateIndex
CREATE INDEX "ProductionLine_location_idx" ON "ProductionLine"("location");

-- AddForeignKey
ALTER TABLE "RoboticArm" ADD CONSTRAINT "RoboticArm_productionLineId_fkey" FOREIGN KEY ("productionLineId") REFERENCES "ProductionLine"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ServoMotor" ADD CONSTRAINT "ServoMotor_roboticArmId_fkey" FOREIGN KEY ("roboticArmId") REFERENCES "RoboticArm"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TelemetryData" ADD CONSTRAINT "TelemetryData_servoMotorId_fkey" FOREIGN KEY ("servoMotorId") REFERENCES "ServoMotor"("id") ON DELETE CASCADE ON UPDATE CASCADE;
