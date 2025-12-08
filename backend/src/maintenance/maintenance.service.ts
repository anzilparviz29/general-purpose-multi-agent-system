import { Injectable, NotFoundException, BadRequestException, Logger } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateMaintenanceRecordDto } from './dto/create-maintenance-record.dto';
import { UpdateMaintenanceRecordDto } from './dto/update-maintenance-record.dto';
import { MaintenanceStatus, MaintenanceType } from '@prisma/client';
import { ServiceNowService } from '../servicenow/servicenow.service';

@Injectable()
export class MaintenanceService {
  private readonly logger = new Logger(MaintenanceService.name);

  constructor(
    private prisma: PrismaService,
    private serviceNowService: ServiceNowService,
  ) {}

  async create(createMaintenanceRecordDto: CreateMaintenanceRecordDto) {
    const { scheduledDate, startedAt, completedAt, dueDate, nextMaintenanceDate, ...rest } = createMaintenanceRecordDto;

    // Create the maintenance record first
    const maintenanceRecord = await this.prisma.maintenanceRecord.create({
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

    // Create ServiceNow incident for non-planning maintenance
    if (maintenanceRecord.priority !== 'LOW' && maintenanceRecord.status !== 'COMPLETED') {
      try {
        const incident = await this.serviceNowService.createIncident({
          maintenanceActivityId: maintenanceRecord.activityId,
          equipmentName: maintenanceRecord.equipmentName,
          maintenanceType: maintenanceRecord.type,
          priority: maintenanceRecord.priority,
          description: maintenanceRecord.description,
          technician: maintenanceRecord.technician || undefined,
          roboticArmName: maintenanceRecord.roboticArm?.name,
          servoMotorName: maintenanceRecord.servoMotor?.motorName,
        });

        // Update maintenance record with ServiceNow incident details
        const updatedRecord = await this.prisma.maintenanceRecord.update({
          where: { id: maintenanceRecord.id },
          data: {
            incidentNumber: incident.number,
            incidentSysId: incident.sys_id,
            incidentUrl: this.serviceNowService.buildIncidentUrl(incident.sys_id!),
          },
          include: {
            servoMotor: true,
            roboticArm: true,
          },
        });

        this.logger.log(`Created ServiceNow incident ${incident.number} for maintenance ${maintenanceRecord.activityId}`);
        return updatedRecord;
      } catch (error) {
        this.logger.error(`Failed to create ServiceNow incident for maintenance ${maintenanceRecord.activityId}`, error);
        // Return the maintenance record even if ServiceNow creation fails
        return maintenanceRecord;
      }
    }

    return maintenanceRecord;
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
    const existingRecord = await this.findOne(id); // Check if exists

    const { scheduledDate, startedAt, completedAt, dueDate, nextMaintenanceDate, ...rest } = updateMaintenanceRecordDto;

    const updatedRecord = await this.prisma.maintenanceRecord.update({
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

    // Update ServiceNow incident if it exists
    if (existingRecord.incidentSysId) {
      try {
        const workNotes: string[] = [];

        // Status changes
        if (updateMaintenanceRecordDto.status && updateMaintenanceRecordDto.status !== existingRecord.status) {
          workNotes.push(`Maintenance status changed from ${existingRecord.status} to ${updateMaintenanceRecordDto.status}`);
          
          // Map maintenance status to ServiceNow incident state
          let incidentState: string | undefined;
          if (updateMaintenanceRecordDto.status === 'COMPLETED') {
            incidentState = '6'; // Resolved
          } else if (updateMaintenanceRecordDto.status === 'CANCELLED') {
            incidentState = '8'; // Canceled
          } else if (updateMaintenanceRecordDto.status === 'ON_HOLD') {
            incidentState = '3'; // On Hold
          } else if (updateMaintenanceRecordDto.status === 'IN_PROGRESS') {
            incidentState = '2'; // In Progress
          }

          if (incidentState) {
            await this.serviceNowService.updateIncident({
              sysId: existingRecord.incidentSysId,
              state: incidentState,
              work_notes: workNotes.join('\n'),
              close_notes: updateMaintenanceRecordDto.status === 'COMPLETED' 
                ? updateMaintenanceRecordDto.actionsTaken || 'Maintenance completed'
                : undefined,
            });
            this.logger.log(`Updated ServiceNow incident ${existingRecord.incidentNumber} for maintenance ${existingRecord.activityId}`);
          }
        } else if (updateMaintenanceRecordDto.actionsTaken) {
          // Add work notes if actions were taken
          await this.serviceNowService.addWorkNotes(
            existingRecord.incidentSysId,
            `Actions taken: ${updateMaintenanceRecordDto.actionsTaken}`,
          );
        }
      } catch (error) {
        this.logger.error(`Failed to update ServiceNow incident for maintenance ${existingRecord.activityId}`, error);
        // Continue even if ServiceNow update fails
      }
    }

    return updatedRecord;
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

  /**
   * Manually create a ServiceNow incident for an existing maintenance record
   */
  async createIncidentForMaintenance(maintenanceId: string) {
    const maintenanceRecord = await this.findOne(maintenanceId);

    if (maintenanceRecord.incidentSysId) {
      throw new BadRequestException('ServiceNow incident already exists for this maintenance record');
    }

    try {
      const incident = await this.serviceNowService.createIncident({
        maintenanceActivityId: maintenanceRecord.activityId,
        equipmentName: maintenanceRecord.equipmentName,
        maintenanceType: maintenanceRecord.type,
        priority: maintenanceRecord.priority,
        description: maintenanceRecord.description,
        technician: maintenanceRecord.technician || undefined,
        roboticArmName: maintenanceRecord.roboticArm?.name,
        servoMotorName: maintenanceRecord.servoMotor?.motorName,
      });

      return this.prisma.maintenanceRecord.update({
        where: { id: maintenanceId },
        data: {
          incidentNumber: incident.number,
          incidentSysId: incident.sys_id,
          incidentUrl: this.serviceNowService.buildIncidentUrl(incident.sys_id!),
        },
        include: {
          servoMotor: true,
          roboticArm: true,
        },
      });
    } catch (error) {
      this.logger.error(`Failed to create ServiceNow incident for maintenance ${maintenanceRecord.activityId}`, error);
      throw error;
    }
  }

  /**
   * Get ServiceNow incident details for a maintenance record
   */
  async getIncidentDetails(maintenanceId: string) {
    const maintenanceRecord = await this.findOne(maintenanceId);

    if (!maintenanceRecord.incidentSysId) {
      throw new NotFoundException('No ServiceNow incident associated with this maintenance record');
    }

    try {
      return await this.serviceNowService.getIncident(maintenanceRecord.incidentSysId);
    } catch (error) {
      this.logger.error(`Failed to get ServiceNow incident details for maintenance ${maintenanceRecord.activityId}`, error);
      throw error;
    }
  }

  /**
   * Sync maintenance status from ServiceNow incident
   * Called by webhook when ServiceNow incident is updated
   */
  async syncFromServiceNow(data: {
    maintenanceActivityId: string;
    incidentState: string;
    incidentSysId: string;
    incidentNumber: string;
    workNotes?: string;
  }) {
    const { maintenanceActivityId, incidentState, incidentSysId, incidentNumber, workNotes } = data;

    this.logger.log(`Syncing maintenance ${maintenanceActivityId} from ServiceNow incident ${incidentNumber}`);

    // Find maintenance record by activity ID
    const maintenanceRecord = await this.prisma.maintenanceRecord.findFirst({
      where: { activityId: maintenanceActivityId },
    });

    if (!maintenanceRecord) {
      this.logger.warn(`Maintenance record not found for activity ID ${maintenanceActivityId}`);
      return;
    }

    // Map ServiceNow incident state to maintenance status
    let newStatus: MaintenanceStatus | undefined;
    
    switch (incidentState) {
      case '1': // New
      case '2': // In Progress
        newStatus = 'IN_PROGRESS';
        break;
      case '3': // On Hold
        newStatus = 'ON_HOLD';
        break;
      case '6': // Resolved
      case '7': // Closed
        newStatus = 'COMPLETED';
        break;
      case '8': // Canceled
        newStatus = 'CANCELLED';
        break;
      default:
        this.logger.warn(`Unknown ServiceNow incident state: ${incidentState}`);
    }

    // Prepare update data
    const updateData: any = {
      incidentNumber,
      incidentSysId,
      incidentUrl: this.serviceNowService.buildIncidentUrl(incidentSysId),
    };

    if (newStatus && newStatus !== maintenanceRecord.status) {
      updateData.status = newStatus;
      this.logger.log(`Updating maintenance ${maintenanceActivityId} status from ${maintenanceRecord.status} to ${newStatus}`);
    }

    // If incident is resolved/closed, set completion data
    if (incidentState === '6' || incidentState === '7') {
      if (!maintenanceRecord.completedAt) {
        updateData.completedAt = new Date();
      }
      if (workNotes && !maintenanceRecord.actionsTaken) {
        updateData.actionsTaken = workNotes;
      }
    }

    // Update maintenance record
    await this.prisma.maintenanceRecord.update({
      where: { id: maintenanceRecord.id },
      data: updateData,
    });

    this.logger.log(`Successfully synced maintenance ${maintenanceActivityId} from ServiceNow incident ${incidentNumber}`);
  }
}
