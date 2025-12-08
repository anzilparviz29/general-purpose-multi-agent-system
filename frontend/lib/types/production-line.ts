/**
 * Production Line Types
 * TypeScript interfaces and types for production line management
 */

export enum LineStatus {
  ACTIVE = 'ACTIVE',
  OFFLINE = 'OFFLINE',
  MAINTENANCE = 'MAINTENANCE',
  IDLE = 'IDLE',
}

export interface ProductionLine {
  id: string;
  lineId: string;
  lineName: string;
  lineType: string;
  status: LineStatus;
  location: string;
  targetOutput: number;
  currentOutput: number;
  efficiency: number;
  numberOfStations: number | null;
  shiftSchedule: string | null;
  supervisor: string | null;
  commissionDate: Date | null;
  specifications: string | null;
  roboticArms?: Array<{
    id: string;
    name: string;
    model: string;
    status: string;
    location: string;
  }>;
  createdAt: Date;
  updatedAt: Date;
}

export interface CreateProductionLineDto {
  lineId: string;
  lineName: string;
  lineType: string;
  status?: LineStatus;
  location: string;
  targetOutput: number;
  currentOutput?: number;
  efficiency?: number;
  numberOfStations?: number;
  shiftSchedule?: string;
  supervisor?: string;
  commissionDate?: string;
  specifications?: string;
}

export interface UpdateProductionLineDto extends Partial<CreateProductionLineDto> {}

export interface ApiResponse<T> {
  success: boolean;
  data: T | null;
  error?: ApiError;
}

export interface ApiError {
  message: string | string[];
  statusCode?: number;
}
