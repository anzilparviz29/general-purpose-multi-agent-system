import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Delete,
  Query,
} from '@nestjs/common';
import { MaintenanceService } from './maintenance.service';
import { CreateMaintenanceRecordDto } from './dto/create-maintenance-record.dto';
import { UpdateMaintenanceRecordDto } from './dto/update-maintenance-record.dto';
import { MaintenanceStatus, MaintenanceType } from '@prisma/client';

@Controller('maintenance')
export class MaintenanceController {
  constructor(private readonly maintenanceService: MaintenanceService) {}

  @Post()
  create(@Body() createMaintenanceRecordDto: CreateMaintenanceRecordDto) {
    return this.maintenanceService.create(createMaintenanceRecordDto);
  }

  @Get()
  findAll(
    @Query('status') status?: MaintenanceStatus,
    @Query('type') type?: MaintenanceType,
    @Query('servoMotorId') servoMotorId?: string,
    @Query('roboticArmId') roboticArmId?: string,
    @Query('startDate') startDate?: string,
    @Query('endDate') endDate?: string,
  ) {
    return this.maintenanceService.findAll({
      status,
      type,
      servoMotorId,
      roboticArmId,
      startDate,
      endDate,
    });
  }

  @Get('summary')
  getSummary(
    @Query('startDate') startDate?: string,
    @Query('endDate') endDate?: string,
  ) {
    return this.maintenanceService.getMaintenanceSummary({
      startDate,
      endDate,
    });
  }

  @Get('upcoming')
  getUpcoming(@Query('days') days?: string) {
    const daysAhead = days ? parseInt(days, 10) : 30;
    return this.maintenanceService.getUpcomingMaintenance(daysAhead);
  }

  @Get('metrics/servo-motor/:id')
  getServoMotorMetrics(@Param('id') id: string) {
    return this.maintenanceService.getMaintenanceMetrics(id, 'servo');
  }

  @Get('metrics/robotic-arm/:id')
  getRoboticArmMetrics(@Param('id') id: string) {
    return this.maintenanceService.getMaintenanceMetrics(id, 'arm');
  }

  @Get('mtbf/servo-motor/:id')
  getServoMotorMTBF(@Param('id') id: string) {
    return this.maintenanceService.calculateMTBF(id, 'servo');
  }

  @Get('mtbf/robotic-arm/:id')
  getRoboticArmMTBF(@Param('id') id: string) {
    return this.maintenanceService.calculateMTBF(id, 'arm');
  }

  @Get('mttr/servo-motor/:id')
  getServoMotorMTTR(@Param('id') id: string) {
    return this.maintenanceService.calculateMTTR(id, 'servo');
  }

  @Get('mttr/robotic-arm/:id')
  getRoboticArmMTTR(@Param('id') id: string) {
    return this.maintenanceService.calculateMTTR(id, 'arm');
  }

  @Get('availability/servo-motor/:id')
  getServoMotorAvailability(@Param('id') id: string) {
    return this.maintenanceService.calculateAvailability(id, 'servo');
  }

  @Get('availability/robotic-arm/:id')
  getRoboticArmAvailability(@Param('id') id: string) {
    return this.maintenanceService.calculateAvailability(id, 'arm');
  }

  @Post('update-overdue')
  updateOverdueRecords() {
    return this.maintenanceService.updateOverdueRecords();
  }

  @Post(':id/create-incident')
  createIncident(@Param('id') id: string) {
    return this.maintenanceService.createIncidentForMaintenance(id);
  }

  @Get(':id/incident')
  getIncident(@Param('id') id: string) {
    return this.maintenanceService.getIncidentDetails(id);
  }

  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.maintenanceService.findOne(id);
  }

  @Patch(':id')
  update(
    @Param('id') id: string,
    @Body() updateMaintenanceRecordDto: UpdateMaintenanceRecordDto,
  ) {
    return this.maintenanceService.update(id, updateMaintenanceRecordDto);
  }

  @Delete(':id')
  remove(@Param('id') id: string) {
    return this.maintenanceService.remove(id);
  }
}
