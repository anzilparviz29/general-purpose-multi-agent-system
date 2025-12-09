-- CreateEnum
CREATE TYPE "KnowledgeDocType" AS ENUM ('SOP', 'DESK_PROCEDURE', 'TROUBLESHOOTING', 'SAFETY', 'TECHNICAL_SPEC', 'TRAINING', 'POLICY', 'OTHER');

-- CreateEnum
CREATE TYPE "KnowledgeStatus" AS ENUM ('DRAFT', 'REVIEW', 'APPROVED', 'ARCHIVED');

-- CreateEnum
CREATE TYPE "AgentRunStatus" AS ENUM ('RUNNING', 'COMPLETED', 'FAILED', 'CANCELLED');

-- AlterTable
ALTER TABLE "ServoMotor" ADD COLUMN     "aiControlEnabled" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "anomalyDetected" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "anomalySeverity" TEXT,
ADD COLUMN     "anomalyType" TEXT,
ADD COLUMN     "currentSpeed" INTEGER,
ADD COLUMN     "lastAnomalyDetection" TIMESTAMP(3),
ADD COLUMN     "lastSpeedAdjustment" TIMESTAMP(3),
ADD COLUMN     "speedAdjustmentReason" TEXT,
ADD COLUMN     "targetSpeed" INTEGER;

-- CreateTable
CREATE TABLE "SpeedAdjustmentLog" (
    "id" TEXT NOT NULL,
    "servoMotorId" TEXT NOT NULL,
    "previousSpeed" INTEGER NOT NULL,
    "newSpeed" INTEGER NOT NULL,
    "speedChange" INTEGER NOT NULL,
    "anomalyType" TEXT NOT NULL,
    "anomalySeverity" TEXT NOT NULL,
    "telemetrySnapshot" TEXT NOT NULL,
    "adjustmentReason" TEXT NOT NULL,
    "agentName" TEXT NOT NULL DEFAULT 'TelemetryMonitor',
    "confidenceScore" DOUBLE PRECISION,
    "sopReference" TEXT,
    "sopSection" TEXT,
    "appliedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "appliedBy" TEXT NOT NULL DEFAULT 'AI_SYSTEM',
    "wasEffective" BOOLEAN,
    "anomalyResolved" BOOLEAN NOT NULL DEFAULT false,
    "followUpRequired" BOOLEAN NOT NULL DEFAULT false,
    "followUpNotes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "SpeedAdjustmentLog_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "KnowledgeBase" (
    "id" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "content" TEXT NOT NULL,
    "documentType" "KnowledgeDocType" NOT NULL DEFAULT 'SOP',
    "category" TEXT,
    "tags" TEXT,
    "author" TEXT,
    "version" TEXT NOT NULL DEFAULT '1.0',
    "status" "KnowledgeStatus" NOT NULL DEFAULT 'DRAFT',
    "filePath" TEXT,
    "fileUrl" TEXT,
    "fileSize" INTEGER,
    "mimeType" TEXT,
    "isIndexed" BOOLEAN NOT NULL DEFAULT false,
    "lastIndexedAt" TIMESTAMP(3),
    "isPublic" BOOLEAN NOT NULL DEFAULT true,
    "allowedRoles" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "KnowledgeBase_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "AIAgentRun" (
    "id" TEXT NOT NULL,
    "clientRunId" TEXT,
    "question" TEXT NOT NULL,
    "context" TEXT,
    "status" "AgentRunStatus" NOT NULL DEFAULT 'RUNNING',
    "currentAgent" TEXT,
    "totalSteps" INTEGER NOT NULL DEFAULT 0,
    "finalAnswer" TEXT,
    "agentOutputs" TEXT,
    "startedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "completedAt" TIMESTAMP(3),
    "durationMs" INTEGER,
    "triggeredBy" TEXT NOT NULL DEFAULT 'USER',
    "triggerSource" TEXT,
    "errorOccurred" BOOLEAN NOT NULL DEFAULT false,
    "errorMessage" TEXT,
    "errorAgent" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "AIAgentRun_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Settings" (
    "id" TEXT NOT NULL,
    "key" TEXT NOT NULL,
    "value" TEXT NOT NULL,
    "description" TEXT,
    "category" TEXT NOT NULL DEFAULT 'GENERAL',
    "isSecret" BOOLEAN NOT NULL DEFAULT false,
    "updatedBy" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Settings_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "SpeedAdjustmentLog_servoMotorId_idx" ON "SpeedAdjustmentLog"("servoMotorId");

-- CreateIndex
CREATE INDEX "SpeedAdjustmentLog_appliedAt_idx" ON "SpeedAdjustmentLog"("appliedAt");

-- CreateIndex
CREATE INDEX "SpeedAdjustmentLog_anomalyType_idx" ON "SpeedAdjustmentLog"("anomalyType");

-- CreateIndex
CREATE INDEX "SpeedAdjustmentLog_anomalySeverity_idx" ON "SpeedAdjustmentLog"("anomalySeverity");

-- CreateIndex
CREATE INDEX "SpeedAdjustmentLog_agentName_idx" ON "SpeedAdjustmentLog"("agentName");

-- CreateIndex
CREATE INDEX "KnowledgeBase_documentType_idx" ON "KnowledgeBase"("documentType");

-- CreateIndex
CREATE INDEX "KnowledgeBase_category_idx" ON "KnowledgeBase"("category");

-- CreateIndex
CREATE INDEX "KnowledgeBase_status_idx" ON "KnowledgeBase"("status");

-- CreateIndex
CREATE INDEX "KnowledgeBase_isIndexed_idx" ON "KnowledgeBase"("isIndexed");

-- CreateIndex
CREATE INDEX "KnowledgeBase_createdAt_idx" ON "KnowledgeBase"("createdAt");

-- CreateIndex
CREATE UNIQUE INDEX "AIAgentRun_clientRunId_key" ON "AIAgentRun"("clientRunId");

-- CreateIndex
CREATE INDEX "AIAgentRun_status_idx" ON "AIAgentRun"("status");

-- CreateIndex
CREATE INDEX "AIAgentRun_currentAgent_idx" ON "AIAgentRun"("currentAgent");

-- CreateIndex
CREATE INDEX "AIAgentRun_startedAt_idx" ON "AIAgentRun"("startedAt");

-- CreateIndex
CREATE INDEX "AIAgentRun_triggeredBy_idx" ON "AIAgentRun"("triggeredBy");

-- CreateIndex
CREATE UNIQUE INDEX "Settings_key_key" ON "Settings"("key");

-- CreateIndex
CREATE INDEX "Settings_category_idx" ON "Settings"("category");

-- CreateIndex
CREATE INDEX "ServoMotor_aiControlEnabled_idx" ON "ServoMotor"("aiControlEnabled");

-- CreateIndex
CREATE INDEX "ServoMotor_anomalyDetected_idx" ON "ServoMotor"("anomalyDetected");

-- CreateIndex
CREATE INDEX "ServoMotor_lastAnomalyDetection_idx" ON "ServoMotor"("lastAnomalyDetection");

-- AddForeignKey
ALTER TABLE "SpeedAdjustmentLog" ADD CONSTRAINT "SpeedAdjustmentLog_servoMotorId_fkey" FOREIGN KEY ("servoMotorId") REFERENCES "ServoMotor"("id") ON DELETE CASCADE ON UPDATE CASCADE;
