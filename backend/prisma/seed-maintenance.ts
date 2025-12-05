import { PrismaClient, MaintenanceType, MaintenanceStatus, MaintenancePriority } from '@prisma/client';

const prisma = new PrismaClient();

async function seedMaintenanceData() {
  console.log('Seeding maintenance data...');

  // Get some existing servo motors and robotic arms
  const servoMotors = await prisma.servoMotor.findMany({ take: 10 });
  const roboticArms = await prisma.roboticArm.findMany({ take: 5 });

  if (servoMotors.length === 0 || roboticArms.length === 0) {
    console.log('No servo motors or robotic arms found. Please seed them first.');
    return;
  }

  const maintenanceRecords = [
    {
      activityId: 'MA-2025-001',
      servoMotorId: servoMotors[0].id,
      equipmentName: `${servoMotors[0].motorName} - Joint ${servoMotors[0].jointPosition}`,
      type: MaintenanceType.PREVENTIVE,
      status: MaintenanceStatus.COMPLETED,
      priority: MaintenancePriority.MEDIUM,
      scheduledDate: new Date('2025-11-15'),
      startedAt: new Date('2025-11-15T08:00:00'),
      completedAt: new Date('2025-11-15T10:30:00'),
      downtimeHours: 2.5,
      estimatedDowntimeHours: 3,
      technician: 'John Smith',
      description: 'Routine servo motor inspection and lubrication',
      actionsTaken: 'Inspected motor, cleaned components, applied fresh lubrication, tested operation',
      partsReplaced: 'Lubricant, seals',
      laborCost: 150,
      partsCost: 45,
      totalCost: 195,
      failureOccurred: false,
      timeToRepairHours: 2.5,
      nextMaintenanceDate: new Date('2026-02-15'),
      checklistCompleted: true,
    },
    {
      activityId: 'MA-2025-002',
      servoMotorId: servoMotors[1]?.id,
      equipmentName: `${servoMotors[1]?.motorName} - Joint ${servoMotors[1]?.jointPosition}`,
      type: MaintenanceType.CORRECTIVE,
      status: MaintenanceStatus.COMPLETED,
      priority: MaintenancePriority.HIGH,
      scheduledDate: new Date('2025-11-20'),
      startedAt: new Date('2025-11-20T14:00:00'),
      completedAt: new Date('2025-11-20T18:00:00'),
      downtimeHours: 4,
      estimatedDowntimeHours: 3,
      technician: 'Sarah Johnson',
      description: 'Repair elevated vibration issue',
      issueReported: 'Abnormal vibration detected during operation',
      rootCause: 'Worn bearing causing imbalance',
      actionsTaken: 'Replaced bearing, re-aligned motor, balanced shaft, tested operation',
      partsReplaced: 'Bearing assembly, mounting bolts',
      laborCost: 240,
      partsCost: 180,
      totalCost: 420,
      failureOccurred: true,
      timeToRepairHours: 4,
      timeSinceLastFailure: 2400,
      nextMaintenanceDate: new Date('2026-01-20'),
      checklistCompleted: true,
    },
    {
      activityId: 'MA-2025-003',
      servoMotorId: servoMotors[2]?.id,
      equipmentName: `${servoMotors[2]?.motorName} - Joint ${servoMotors[2]?.jointPosition}`,
      type: MaintenanceType.EMERGENCY,
      status: MaintenanceStatus.COMPLETED,
      priority: MaintenancePriority.CRITICAL,
      scheduledDate: new Date('2025-11-25'),
      startedAt: new Date('2025-11-25T02:00:00'),
      completedAt: new Date('2025-11-25T08:00:00'),
      downtimeHours: 6,
      estimatedDowntimeHours: 4,
      technician: 'Mike Davis',
      description: 'Temperature sensor replacement and cooling system check',
      issueReported: 'High temperature alarm, motor overheating',
      rootCause: 'Failed temperature sensor and blocked cooling fins',
      actionsTaken: 'Replaced temperature sensor, cleaned cooling system, verified thermal management',
      partsReplaced: 'Temperature sensor, thermal paste',
      laborCost: 360,
      partsCost: 95,
      totalCost: 455,
      failureOccurred: true,
      timeToRepairHours: 6,
      timeSinceLastFailure: 1800,
      nextMaintenanceDate: new Date('2025-12-25'),
      checklistCompleted: true,
    },
    {
      activityId: 'MA-2025-004',
      roboticArmId: roboticArms[0]?.id,
      equipmentName: `${roboticArms[0]?.name} End Effector`,
      type: MaintenanceType.PREVENTIVE,
      status: MaintenanceStatus.COMPLETED,
      priority: MaintenancePriority.LOW,
      scheduledDate: new Date('2025-11-28'),
      startedAt: new Date('2025-11-28T09:00:00'),
      completedAt: new Date('2025-11-28T10:30:00'),
      downtimeHours: 1.5,
      estimatedDowntimeHours: 2,
      technician: 'John Smith',
      description: 'End effector calibration and alignment',
      actionsTaken: 'Calibrated gripper, adjusted alignment, verified positioning accuracy',
      laborCost: 120,
      partsCost: 0,
      totalCost: 120,
      failureOccurred: false,
      timeToRepairHours: 1.5,
      nextMaintenanceDate: new Date('2026-02-28'),
      checklistCompleted: true,
    },
    {
      activityId: 'MA-2025-005',
      servoMotorId: servoMotors[3]?.id,
      equipmentName: `${servoMotors[3]?.motorName} - Joint ${servoMotors[3]?.jointPosition}`,
      type: MaintenanceType.PREVENTIVE,
      status: MaintenanceStatus.COMPLETED,
      priority: MaintenancePriority.MEDIUM,
      scheduledDate: new Date('2025-11-27'),
      startedAt: new Date('2025-11-27T13:00:00'),
      completedAt: new Date('2025-11-27T16:00:00'),
      downtimeHours: 3,
      estimatedDowntimeHours: 3,
      technician: 'Sarah Johnson',
      description: 'Servo motor bearing replacement',
      actionsTaken: 'Replaced worn bearings, lubricated components, tested motor performance',
      partsReplaced: 'Bearing set, seals',
      laborCost: 200,
      partsCost: 150,
      totalCost: 350,
      failureOccurred: false,
      timeToRepairHours: 3,
      nextMaintenanceDate: new Date('2026-02-27'),
      checklistCompleted: true,
    },
    {
      activityId: 'MA-2025-006',
      roboticArmId: roboticArms[1]?.id,
      equipmentName: `${roboticArms[1]?.name} Control Unit`,
      type: MaintenanceType.CORRECTIVE,
      status: MaintenanceStatus.SCHEDULED,
      priority: MaintenancePriority.MEDIUM,
      scheduledDate: new Date('2025-12-10'),
      estimatedDowntimeHours: 2,
      technician: 'Mike Davis',
      description: 'Software update and diagnostic check',
      failureOccurred: false,
    },
    {
      activityId: 'MA-2025-007',
      servoMotorId: servoMotors[4]?.id,
      equipmentName: `${servoMotors[4]?.motorName} - Joint ${servoMotors[4]?.jointPosition}`,
      type: MaintenanceType.PREVENTIVE,
      status: MaintenanceStatus.SCHEDULED,
      priority: MaintenancePriority.LOW,
      scheduledDate: new Date('2025-12-15'),
      estimatedDowntimeHours: 2,
      technician: 'John Smith',
      description: 'Routine inspection and cleaning',
      failureOccurred: false,
    },
    {
      activityId: 'MA-2025-008',
      servoMotorId: servoMotors[5]?.id,
      equipmentName: `${servoMotors[5]?.motorName} - Joint ${servoMotors[5]?.jointPosition}`,
      type: MaintenanceType.PREDICTIVE,
      status: MaintenanceStatus.IN_PROGRESS,
      priority: MaintenancePriority.MEDIUM,
      scheduledDate: new Date('2025-12-05'),
      startedAt: new Date('2025-12-05T10:00:00'),
      estimatedDowntimeHours: 3,
      technician: 'Sarah Johnson',
      description: 'Vibration analysis indicated potential bearing wear',
      issueReported: 'Vibration trend analysis shows increasing amplitude',
      failureOccurred: false,
    },
    {
      activityId: 'MA-2025-009',
      roboticArmId: roboticArms[2]?.id,
      equipmentName: `${roboticArms[2]?.name} Cable Management`,
      type: MaintenanceType.INSPECTION,
      status: MaintenanceStatus.SCHEDULED,
      priority: MaintenancePriority.LOW,
      scheduledDate: new Date('2025-12-20'),
      estimatedDowntimeHours: 1,
      technician: 'Mike Davis',
      description: 'Cable wear inspection and routing check',
      failureOccurred: false,
    },
    {
      activityId: 'MA-2025-010',
      servoMotorId: servoMotors[6]?.id,
      equipmentName: `${servoMotors[6]?.motorName} - Joint ${servoMotors[6]?.jointPosition}`,
      type: MaintenanceType.PREVENTIVE,
      status: MaintenanceStatus.SCHEDULED,
      priority: MaintenancePriority.MEDIUM,
      scheduledDate: new Date('2025-12-08'),
      estimatedDowntimeHours: 2.5,
      technician: 'John Smith',
      description: 'Scheduled lubrication and cleaning',
      failureOccurred: false,
    },
  ];

  for (const record of maintenanceRecords) {
    try {
      await prisma.maintenanceRecord.create({
        data: record,
      });
      console.log(`Created maintenance record: ${record.activityId}`);
    } catch (error) {
      console.error(`Failed to create ${record.activityId}:`, error);
    }
  }

  console.log('Maintenance data seeding completed!');
}

seedMaintenanceData()
  .catch((e) => {
    console.error('Error seeding maintenance data:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
