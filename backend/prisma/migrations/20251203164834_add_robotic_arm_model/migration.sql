-- CreateEnum
CREATE TYPE "ArmStatus" AS ENUM ('ONLINE', 'OFFLINE', 'MAINTENANCE', 'ERROR');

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
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "RoboticArm_pkey" PRIMARY KEY ("id")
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
