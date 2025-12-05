/*
  Warnings:

  - Added the required column `current` to the `TelemetryData` table without a default value. This is not possible if the table is not empty.
  - Added the required column `power` to the `TelemetryData` table without a default value. This is not possible if the table is not empty.
  - Added the required column `voltage` to the `TelemetryData` table without a default value. This is not possible if the table is not empty.

*/
-- AlterTable - Add columns with default values for existing rows
ALTER TABLE "TelemetryData" ADD COLUMN     "current" DOUBLE PRECISION NOT NULL DEFAULT 2.5,
ADD COLUMN     "voltage" DOUBLE PRECISION NOT NULL DEFAULT 24.0,
ADD COLUMN     "power" DOUBLE PRECISION NOT NULL DEFAULT 60.0;

-- Remove default values for future inserts
ALTER TABLE "TelemetryData" ALTER COLUMN "current" DROP DEFAULT,
ALTER COLUMN "voltage" DROP DEFAULT,
ALTER COLUMN "power" DROP DEFAULT;
