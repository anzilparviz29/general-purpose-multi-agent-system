import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateMaintenanceRecordDto } from './dto/create-maintenance-record.dto';
import { UpdateMaintenanceRecordDto } from './dto/update-maintenance-record.dto';
import { MaintenanceStatus, MaintenanceType } from '@prisma/client';

@Injectable()
export class MaintenanceService {
  constructor(private prisma: PrismaService) {}

  async create(createMaintenanceRecordDto: CreateMaintenanceRecordDto) {
    const { scheduledDate, startedAt, completedAt, dueDate, nextMaintenanceDate, ...rest } = createMaintenanceRecordDto;

    return this.prisma.maintenanceRecord.create({
      data: {
        ...rest,
        scheduledDate: new Date(scheduledDate),
        startedAt: startedAt ? new Date(startedAt) : undefined,
        completedAt: completedAt ? new Date(completedAt) : undefined,
        dueDate: dueDate ? new Date(dueDate) : undefined,
        nextMaintenanceDate: nextMaintenanceDate ? new Date(nextMaintenanceDate) : undefined,
      },
      include: {
        servoMotor: true,
        roboticArm: true,
      },
    });
  }

  async findAll(filters?: {
    status?: MaintenanceStatus;
    type?: MaintenanceType;
    servoMotorId?: string;
    roboticArmId?: string;
    startDate?: string;
    endDate?: string;
  }) {
    const where: any = {};

    if (filters?.status) {
      where.status = filters.status;
    }

    if (filters?.type) {
      where.type = filters.type;
    }

    if (filters?.servoMotorId) {
      where.servoMotorId = filters.servoMotorId;
    }

    if (filters?.roboticArmId) {
      where.roboticArmId = filters.roboticArmId;
    }

    if (filters?.startDate || filters?.endDate) {
      where.scheduledDate = {};
      if (filters.startDate) {
        where.scheduledDate.gte = new Date(filters.startDate);
      }
      if (filters.endDate) {
        where.scheduledDate.lte = new Date(filters.endDate);
      }
    }

    return this.prisma.maintenanceRecord.findMany({
      where,
      include: {
        servoMotor: {
          select: {
            id: true,
            motorId: true,
            motorName: true,
            jointPosition: true,
          },
        },
        roboticArm: {
          select: {
            id: true,
            name: true,
            model: true,
          },
        },
      },
      orderBy: {
        scheduledDate: 'desc',
      },
    });
  }

  async findOne(id: string) {
    const record = await this.prisma.maintenanceRecord.findUnique({
      where: { id },
      include: {
        servoMotor: true,
        roboticArm: true,
      },
    });

    if (!record) {
      throw new NotFoundException(`Maintenance record with ID ${id} not found`);
    }

    return record;
  }

  async update(id: string, updateMaintenanceRecordDto: UpdateMaintenanceRecordDto) {
    await this.findOne(id); // Check if exists

    const { scheduledDate, startedAt, completedAt, dueDate, nextMaintenanceDate, ...rest } = updateMaintenanceRecordDto;

    return this.prisma.maintenanceRecord.update({
      where: { id },
      data: {
        ...rest,
        scheduledDate: scheduledDate ? new Date(scheduledDate) : undefined,
        startedAt: startedAt ? new Date(startedAt) : undefined,
        completedAt: completedAt ? new Date(completedAt) : undefined,
        dueDate: dueDate ? new Date(dueDate) : undefined,
        nextMaintenanceDate: nextMaintenanceDate ? new Date(nextMaintenanceDate) : undefined,
      },
      include: {
        servoMotor: true,
        roboticArm: true,
      },
    });
  }

  async remove(id: string) {
    await this.findOne(id); // Check if exists

    return this.prisma.maintenanceRecord.delete({
      where: { id },
    });
  }

  /**
   * Calculate Mean Time Between Failures (MTBF)
   * MTBF = Total Operating Time / Number of Failures
   */
  async calculateMTBF(equipmentId: string, equipmentType: 'servo' | 'arm'): Promise<number> {
    const where = equipmentType === 'servo' 
      ? { servoMotorId: equipmentId }
      : { roboticArmId: equipmentId };

    const failures = await this.prisma.maintenanceRecord.findMany({
      where: {
        ...where,
        failureOccurred: true,
        completedAt: { not: null },
      },
      orderBy: {
        completedAt: 'asc',
      },
    });

    if (failures.length < 2) {
      return 0; // Need at least 2 failures to calculate MTBF
    }

    // Get equipment operational hours
    let operationalHours = 0;
    if (equipmentType === 'servo') {
      const servo = await this.prisma.servoMotor.findUnique({
        where: { id: equipmentId },
        include: { roboticArm: true },
      });
      operationalHours = servo?.roboticArm?.operationalHours || 0;
    } else {
      const arm = await this.prisma.roboticArm.findUnique({
        where: { id: equipmentId },
      });
      operationalHours = arm?.operationalHours || 0;
    }

    // MTBF = Total Operating Time / Number of Failures
    const numberOfFailures = failures.length;
    const mtbf = operationalHours / numberOfFailures;

    return Math.round(mtbf * 100) / 100; // Round to 2 decimal places
  }

  /**
   * Calculate Mean Time To Repair (MTTR)
   * MTTR = Total Repair Time / Number of Repairs
   */
  async calculateMTTR(equipmentId: string, equipmentType: 'servo' | 'arm'): Promise<number> {
    const where = equipmentType === 'servo' 
      ? { servoMotorId: equipmentId }
      : { roboticArmId: equipmentId };

    const repairs = await this.prisma.maintenanceRecord.findMany({
      where: {
        ...where,
        timeToRepairHours: { not: null },
        status: MaintenanceStatus.COMPLETED,
      },
    });

    if (repairs.length === 0) {
      return 0;
    }

    const totalRepairTime = repairs.reduce(
      (sum, record) => sum + (record.timeToRepairHours || 0),
      0
    );

    const mttr = totalRepairTime / repairs.length;

    return Math.round(mttr * 100) / 100; // Round to 2 decimal places
  }

  /**
   * Calculate Availability
   * Availability = (Total Time - Downtime) / Total Time * 100
   */
  async calculateAvailability(equipmentId: string, equipmentType: 'servo' | 'arm'): Promise<number> {
    const where = equipmentType === 'servo' 
      ? { servoMotorId: equipmentId }
      : { roboticArmId: equipmentId };

    // Get total downtime from maintenance records
    const maintenanceRecords = await this.prisma.maintenanceRecord.findMany({
      where: {
        ...where,
        downtimeHours: { not: null },
      },
    });

    const totalDowntime = maintenanceRecords.reduce(
      (sum, record) => sum + (record.downtimeHours || 0),
      0
    );

    // Get operational hours
    let operationalHours = 0;
    if (equipmentType === 'servo') {
      const servo = await this.prisma.servoMotor.findUnique({
        where: { id: equipmentId },
        include: { roboticArm: true },
      });
      operationalHours = servo?.roboticArm?.operationalHours || 0;
    } else {
      const arm = await this.prisma.roboticArm.findUnique({
        where: { id: equipmentId },
      });
      operationalHours = arm?.operationalHours || 0;
    }

    if (operationalHours === 0) {
      return 100; // No operational hours yet
    }

    const availability = ((operationalHours - totalDowntime) / operationalHours) * 100;

    return Math.round(availability * 100) / 100; // Round to 2 decimal places
  }

  /**
   * Get comprehensive maintenance metrics for equipment
   */
  async getMaintenanceMetrics(equipmentId: string, equipmentType: 'servo' | 'arm') {
    const where = equipmentType === 'servo' 
      ? { servoMotorId: equipmentId }
      : { roboticArmId: equipmentId };

    // Get all maintenance records
    const allRecords = await this.prisma.maintenanceRecord.findMany({
      where,
    });

    // Get completed maintenance
    const completedRecords = allRecords.filter(r => r.status === MaintenanceStatus.COMPLETED);

    // Get failures
    const failures = allRecords.filter(r => r.failureOccurred);

    // Calculate metrics
    const mtbf = await this.calculateMTBF(equipmentId, equipmentType);
    const mttr = await this.calculateMTTR(equipmentId, equipmentType);
    const availability = await this.calculateAvailability(equipmentId, equipmentType);

    // Calculate total downtime
    const totalDowntime = allRecords.reduce(
      (sum, record) => sum + (record.downtimeHours || 0),
      0
    );

    // Calculate total cost
    const totalCost = completedRecords.reduce(
      (sum, record) => sum + (record.totalCost || 0),
      0
    );

    // Calculate average response time (time from scheduled to started)
    const recordsWithResponse = allRecords.filter(r => r.startedAt && r.scheduledDate);
    const avgResponseTime = recordsWithResponse.length > 0
      ? recordsWithResponse.reduce((sum, record) => {
          const diff = record.startedAt!.getTime() - record.scheduledDate.getTime();
          return sum + (diff / (1000 * 60 * 60)); // Convert to hours
        }, 0) / recordsWithResponse.length
      : 0;

    // Calculate average completion time (time from started to completed)
    const recordsWithCompletion = completedRecords.filter(r => r.startedAt && r.completedAt);
    const avgCompletionTime = recordsWithCompletion.length > 0
      ? recordsWithCompletion.reduce((sum, record) => {
          const diff = record.completedAt!.getTime() - record.startedAt!.getTime();
          return sum + (diff / (1000 * 60 * 60)); // Convert to hours
        }, 0) / recordsWithCompletion.length
      : 0;

    // Calculate first-time fix rate
    const correctiveRecords = allRecords.filter(
      r => r.type === MaintenanceType.CORRECTIVE || r.type === MaintenanceType.EMERGENCY
    );
    const firstTimeFixes = correctiveRecords.filter(r => r.status === MaintenanceStatus.COMPLETED);
    const firstTimeFixRate = correctiveRecords.length > 0
      ? (firstTimeFixes.length / correctiveRecords.length) * 100
      : 100;

    // Calculate preventive maintenance compliance
    const preventiveRecords = allRecords.filter(r => r.type === MaintenanceType.PREVENTIVE);
    const completedPreventive = preventiveRecords.filter(r => r.status === MaintenanceStatus.COMPLETED);
    const preventiveCompliance = preventiveRecords.length > 0
      ? (completedPreventive.length / preventiveRecords.length) * 100
      : 100;

    return {
      mtbf: Math.round(mtbf * 100) / 100,
      mttr: Math.round(mttr * 100) / 100,
      availability: Math.round(availability * 100) / 100,
      totalMaintenanceActivities: allRecords.length,
      completedActivities: completedRecords.length,
      failureCount: failures.length,
      totalDowntime: Math.round(totalDowntime * 100) / 100,
      totalCost: Math.round(totalCost * 100) / 100,
      avgResponseTime: Math.round(avgResponseTime * 100) / 100,
      avgCompletionTime: Math.round(avgCompletionTime * 100) / 100,
      firstTimeFixRate: Math.round(firstTimeFixRate * 100) / 100,
      preventiveCompliance: Math.round(preventiveCompliance * 100) / 100,
    };
  }

  /**
   * Get upcoming maintenance activities
   */
  async getUpcomingMaintenance(daysAhead = 30) {
    const today = new Date();
    const futureDate = new Date();
    futureDate.setDate(today.getDate() + daysAhead);

    return this.prisma.maintenanceRecord.findMany({
      where: {
        status: MaintenanceStatus.SCHEDULED,
        scheduledDate: {
          gte: today,
          lte: futureDate,
        },
      },
      include: {
        servoMotor: {
          select: {
            id: true,
            motorId: true,
            motorName: true,
            jointPosition: true,
          },
        },
        roboticArm: {
          select: {
            id: true,
            name: true,
            model: true,
          },
        },
      },
      orderBy: {
        scheduledDate: 'asc',
      },
    });
  }

  /**
   * Get maintenance summary/statistics
   */
  async getMaintenanceSummary(filters?: { startDate?: string; endDate?: string }) {
    const where: any = {};

    if (filters?.startDate || filters?.endDate) {
      where.scheduledDate = {};
      if (filters.startDate) {
        where.scheduledDate.gte = new Date(filters.startDate);
      }
      if (filters.endDate) {
        where.scheduledDate.lte = new Date(filters.endDate);
      }
    }

    const allRecords = await this.prisma.maintenanceRecord.findMany({ where });

    const summary = {
      total: allRecords.length,
      completed: allRecords.filter(r => r.status === MaintenanceStatus.COMPLETED).length,
      inProgress: allRecords.filter(r => r.status === MaintenanceStatus.IN_PROGRESS).length,
      scheduled: allRecords.filter(r => r.status === MaintenanceStatus.SCHEDULED).length,
      overdue: allRecords.filter(r => r.status === MaintenanceStatus.OVERDUE).length,
      cancelled: allRecords.filter(r => r.status === MaintenanceStatus.CANCELLED).length,
      
      preventive: allRecords.filter(r => r.type === MaintenanceType.PREVENTIVE).length,
      corrective: allRecords.filter(r => r.type === MaintenanceType.CORRECTIVE).length,
      emergency: allRecords.filter(r => r.type === MaintenanceType.EMERGENCY).length,
      predictive: allRecords.filter(r => r.type === MaintenanceType.PREDICTIVE).length,
      inspection: allRecords.filter(r => r.type === MaintenanceType.INSPECTION).length,
      
      totalDowntime: allRecords.reduce((sum, r) => sum + (r.downtimeHours || 0), 0),
      totalCost: allRecords.reduce((sum, r) => sum + (r.totalCost || 0), 0),
      avgDowntime: allRecords.length > 0 
        ? allRecords.reduce((sum, r) => sum + (r.downtimeHours || 0), 0) / allRecords.length 
        : 0,
    };

    return {
      ...summary,
      totalDowntime: Math.round(summary.totalDowntime * 100) / 100,
      totalCost: Math.round(summary.totalCost * 100) / 100,
      avgDowntime: Math.round(summary.avgDowntime * 100) / 100,
    };
  }

  /**
   * Update overdue maintenance records
   * Checks all SCHEDULED and IN_PROGRESS records with due dates in the past
   * and updates their status to OVERDUE
   */
  async updateOverdueRecords() {
    const now = new Date();
    
    // Find all records that are overdue but not marked as such
    const overdueRecords = await this.prisma.maintenanceRecord.findMany({
      where: {
        status: {
          in: [MaintenanceStatus.SCHEDULED, MaintenanceStatus.IN_PROGRESS],
        },
        dueDate: {
          not: null,
          lt: now,
        },
      },
    });

    if (overdueRecords.length === 0) {
      return {
        updated: 0,
        records: [],
      };
    }

    // Update all overdue records in a transaction
    const updatePromises = overdueRecords.map(record =>
      this.prisma.maintenanceRecord.update({
        where: { id: record.id },
        data: { status: MaintenanceStatus.OVERDUE },
      })
    );

    const updatedRecords = await Promise.all(updatePromises);

    return {
      updated: updatedRecords.length,
      records: updatedRecords.map(r => ({
        id: r.id,
        activityId: r.activityId,
        equipmentName: r.equipmentName,
        dueDate: r.dueDate,
        previousStatus: overdueRecords.find(or => or.id === r.id)?.status,
        newStatus: r.status,
      })),
    };
  }
}
