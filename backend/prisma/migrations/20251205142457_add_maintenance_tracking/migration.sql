-- CreateEnum
CREATE TYPE "MaintenanceType" AS ENUM ('PREVENTIVE', 'CORRECTIVE', 'EMERGENCY', 'PREDICTIVE', 'INSPECTION');

-- CreateEnum
CREATE TYPE "MaintenanceStatus" AS ENUM ('SCHEDULED', 'IN_PROGRESS', 'COMPLETED', 'CANCELLED', 'OVERDUE', 'ON_HOLD');

-- CreateEnum
CREATE TYPE "MaintenancePriority" AS ENUM ('CRITICAL', 'HIGH', 'MEDIUM', 'LOW');

-- CreateTable
CREATE TABLE "MaintenanceRecord" (
    "id" TEXT NOT NULL,
    "activityId" TEXT NOT NULL,
    "servoMotorId" TEXT,
    "roboticArmId" TEXT,
    "equipmentName" TEXT NOT NULL,
    "type" "MaintenanceType" NOT NULL,
    "status" "MaintenanceStatus" NOT NULL DEFAULT 'SCHEDULED',
    "priority" "MaintenancePriority" NOT NULL DEFAULT 'MEDIUM',
    "scheduledDate" TIMESTAMP(3) NOT NULL,
    "startedAt" TIMESTAMP(3),
    "completedAt" TIMESTAMP(3),
    "dueDate" TIMESTAMP(3),
    "downtimeHours" DOUBLE PRECISION,
    "estimatedDowntimeHours" DOUBLE PRECISION,
    "technician" TEXT,
    "technicianId" TEXT,
    "description" TEXT NOT NULL,
    "notes" TEXT,
    "issueReported" TEXT,
    "rootCause" TEXT,
    "actionsTaken" TEXT,
    "partsReplaced" TEXT,
    "laborCost" DOUBLE PRECISION DEFAULT 0,
    "partsCost" DOUBLE PRECISION DEFAULT 0,
    "totalCost" DOUBLE PRECISION DEFAULT 0,
    "failureOccurred" BOOLEAN NOT NULL DEFAULT false,
    "timeToRepairHours" DOUBLE PRECISION,
    "timeSinceLastFailure" DOUBLE PRECISION,
    "nextMaintenanceDate" TIMESTAMP(3),
    "checklistCompleted" BOOLEAN NOT NULL DEFAULT false,
    "documentationUrl" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "MaintenanceRecord_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "MaintenanceRecord_activityId_key" ON "MaintenanceRecord"("activityId");

-- CreateIndex
CREATE INDEX "MaintenanceRecord_servoMotorId_idx" ON "MaintenanceRecord"("servoMotorId");

-- CreateIndex
CREATE INDEX "MaintenanceRecord_roboticArmId_idx" ON "MaintenanceRecord"("roboticArmId");

-- CreateIndex
CREATE INDEX "MaintenanceRecord_type_idx" ON "MaintenanceRecord"("type");

-- CreateIndex
CREATE INDEX "MaintenanceRecord_status_idx" ON "MaintenanceRecord"("status");

-- CreateIndex
CREATE INDEX "MaintenanceRecord_priority_idx" ON "MaintenanceRecord"("priority");

-- CreateIndex
CREATE INDEX "MaintenanceRecord_scheduledDate_idx" ON "MaintenanceRecord"("scheduledDate");

-- CreateIndex
CREATE INDEX "MaintenanceRecord_completedAt_idx" ON "MaintenanceRecord"("completedAt");

-- CreateIndex
CREATE INDEX "MaintenanceRecord_failureOccurred_idx" ON "MaintenanceRecord"("failureOccurred");

-- AddForeignKey
ALTER TABLE "MaintenanceRecord" ADD CONSTRAINT "MaintenanceRecord_servoMotorId_fkey" FOREIGN KEY ("servoMotorId") REFERENCES "ServoMotor"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "MaintenanceRecord" ADD CONSTRAINT "MaintenanceRecord_roboticArmId_fkey" FOREIGN KEY ("roboticArmId") REFERENCES "RoboticArm"("id") ON DELETE CASCADE ON UPDATE CASCADE;
