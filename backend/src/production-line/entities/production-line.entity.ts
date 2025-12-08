import { ProductionLine } from '@prisma/client';

/**
 * Entity class representing a Production Line
 * Mirrors the Prisma schema model
 */
export class ProductionLineEntity implements ProductionLine {
  id: string;
  lineId: string;
  lineName: string;
  lineType: string;
  status: any; // LineStatus enum
  location: string;
  targetOutput: number;
  currentOutput: number;
  efficiency: number;
  numberOfStations: number | null;
  shiftSchedule: string | null;
  supervisor: string | null;
  commissionDate: Date | null;
  specifications: string | null;
  createdAt: Date;
  updatedAt: Date;
}
