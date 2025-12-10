import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Seeding database...');

  // Clear existing data
  await prisma.maintenanceRecord.deleteMany();
  await prisma.servoMotor.deleteMany();
  await prisma.roboticArm.deleteMany();
  await prisma.productionLine.deleteMany();
  await prisma.user.deleteMany();
  console.log('✓ Cleared existing data');

  // Create sample users
  const users = await Promise.all([
    prisma.user.create({
      data: {
        email: 'admin@factory.com',
        name: 'Admin User',
      },
    }),
    prisma.user.create({
      data: {
        email: 'operator@factory.com',
        name: 'Factory Operator',
      },
    }),
  ]);
  console.log(`✓ Created ${users.length} users`);

  // Production line configurations
  const productionLineConfigs = [
    {
      lineId: 'LINE-001',
      lineName: 'Assembly Line A',
      lineType: 'Assembly',
      status: 'ACTIVE' as const,
      location: 'Floor 1, Zone A',
      targetOutput: 500,
      currentOutput: 487,
      efficiency: 97.4,
      numberOfStations: 5,
      shiftSchedule: '3-shift',
      supervisor: 'Jennifer Martinez',
      commissionDate: new Date('2023-06-15'),
      specifications: 'High-precision electronics assembly line with automated component placement and quality inspection stations',
    },
    {
      lineId: 'LINE-002',
      lineName: 'Welding Line B',
      lineType: 'Welding',
      status: 'ACTIVE' as const,
      location: 'Floor 1, Zone B',
      targetOutput: 300,
      currentOutput: 285,
      efficiency: 95.0,
      numberOfStations: 5,
      shiftSchedule: '2-shift',
      supervisor: 'Robert Thompson',
      commissionDate: new Date('2023-08-20'),
      specifications: 'Automated robotic welding line for structural components with real-time quality monitoring',
    },
    {
      lineId: 'LINE-003',
      lineName: 'Packaging Line C',
      lineType: 'Packaging',
      status: 'ACTIVE' as const,
      location: 'Floor 2, Zone A',
      targetOutput: 800,
      currentOutput: 756,
      efficiency: 94.5,
      numberOfStations: 5,
      shiftSchedule: '3-shift',
      supervisor: 'Maria Garcia',
      commissionDate: new Date('2023-09-10'),
      specifications: 'High-speed automated packaging with labeling, sealing, and palletizing capabilities',
    },
    {
      lineId: 'LINE-004',
      lineName: 'Material Handling Line D',
      lineType: 'Material Handling',
      status: 'MAINTENANCE' as const,
      location: 'Floor 2, Zone B',
      targetOutput: 400,
      currentOutput: 0,
      efficiency: 0.0,
      numberOfStations: 5,
      shiftSchedule: '2-shift',
      supervisor: 'David Chen',
      commissionDate: new Date('2023-07-05'),
      specifications: 'Heavy-duty material handling line for large component transport and storage',
    },
    {
      lineId: 'LINE-005',
      lineName: 'Quality Inspection Line E',
      lineType: 'Inspection',
      status: 'ACTIVE' as const,
      location: 'Floor 3, Zone A',
      targetOutput: 600,
      currentOutput: 582,
      efficiency: 97.0,
      numberOfStations: 5,
      shiftSchedule: '2-shift',
      supervisor: 'Sarah Johnson',
      commissionDate: new Date('2023-10-01'),
      specifications: 'Advanced automated quality inspection with AI-powered defect detection and classification',
    },
  ];

  // Create production lines
  const productionLines: any[] = [];
  for (const lineConfig of productionLineConfigs) {
    const line = await prisma.productionLine.create({
      data: lineConfig,
    });
    productionLines.push(line);
  }
  console.log(`✓ Created ${productionLines.length} production lines`);

  // Robotic arm configurations with production line assignments
  const armConfigs = [
    {
      name: 'ARM-001',
      model: 'FANUC M-20iA',
      manufacturer: 'FANUC',
      serialNumber: 'FNC-2024-001',
      status: 'ONLINE' as const,
      installationDate: new Date('2024-01-15'),
      lastMaintenanceAt: new Date('2024-11-01'),
      operationalHours: 1250.5,
      maxReach: 1813,
      payload: 20,
      repeatability: 0.08,
      ipRating: 'IP67',
      voltage: 220,
      powerConsumption: 3500,
      location: 'Floor 1, Cell A',
      description: 'High-payload robotic arm for welding operations',
      productionLineId: productionLines[1].id, // Welding Line B
    },
    {
      name: 'ARM-002',
      model: 'KUKA KR 10 R1100',
      manufacturer: 'KUKA',
      serialNumber: 'KUKA-2024-002',
      status: 'ONLINE' as const,
      installationDate: new Date('2024-02-20'),
      lastMaintenanceAt: new Date('2024-10-15'),
      operationalHours: 980.0,
      maxReach: 1100,
      payload: 10,
      repeatability: 0.05,
      ipRating: 'IP65',
      voltage: 230,
      powerConsumption: 2500,
      location: 'Floor 1, Cell B',
      description: 'Precision assembly robotic arm',
      productionLineId: productionLines[0].id, // Assembly Line A
    },
    {
      name: 'ARM-003',
      model: 'ABB IRB 6700',
      manufacturer: 'ABB',
      serialNumber: 'ABB-2024-003',
      status: 'MAINTENANCE' as const,
      installationDate: new Date('2024-03-10'),
      lastMaintenanceAt: new Date('2024-12-01'),
      operationalHours: 750.0,
      maxReach: 2600,
      payload: 150,
      repeatability: 0.06,
      ipRating: 'IP67',
      voltage: 400,
      powerConsumption: 8000,
      location: 'Floor 2, Cell A',
      description: 'Heavy-duty material handling robot',
      productionLineId: productionLines[3].id, // Material Handling Line D
    },
    {
      name: 'ARM-004',
      model: 'Universal Robots UR10e',
      manufacturer: 'Universal Robots',
      serialNumber: 'UR-2024-004',
      status: 'OFFLINE' as const,
      installationDate: new Date('2024-04-05'),
      operationalHours: 450.0,
      maxReach: 1300,
      payload: 12.5,
      repeatability: 0.03,
      ipRating: 'IP54',
      voltage: 100,
      powerConsumption: 500,
      location: 'Floor 1, Cell C',
      description: 'Collaborative robot for light assembly',
      productionLineId: productionLines[0].id, // Assembly Line A
    },
    {
      name: 'ARM-005',
      model: 'Yaskawa Motoman GP8',
      manufacturer: 'Yaskawa',
      serialNumber: 'YAS-2024-005',
      status: 'ERROR' as const,
      installationDate: new Date('2024-05-12'),
      lastMaintenanceAt: new Date('2024-11-20'),
      operationalHours: 890.0,
      maxReach: 730,
      payload: 8,
      repeatability: 0.02,
      ipRating: 'IP67',
      voltage: 200,
      powerConsumption: 1800,
      location: 'Floor 2, Cell B',
      description: 'Compact robot for pick and place operations',
      productionLineId: productionLines[2].id, // Packaging Line C
    },
    {
      name: 'ARM-006',
      model: 'Staubli TX200',
      manufacturer: 'Staubli',
      serialNumber: 'STB-2024-006',
      status: 'ONLINE' as const,
      installationDate: new Date('2024-06-18'),
      lastMaintenanceAt: new Date('2024-11-25'),
      operationalHours: 1100.0,
      maxReach: 2015,
      payload: 90,
      repeatability: 0.04,
      ipRating: 'IP65',
      voltage: 380,
      powerConsumption: 6500,
      location: 'Floor 2, Cell C',
      description: 'Fast cycle-time robot for automotive assembly',
      productionLineId: productionLines[1].id, // Welding Line B
    },
    {
      name: 'ARM-007',
      model: 'Kawasaki RS010N',
      manufacturer: 'Kawasaki',
      serialNumber: 'KWK-2024-007',
      status: 'ONLINE' as const,
      installationDate: new Date('2024-07-22'),
      lastMaintenanceAt: new Date('2024-10-30'),
      operationalHours: 645.5,
      maxReach: 1925,
      payload: 10,
      repeatability: 0.05,
      ipRating: 'IP67',
      voltage: 200,
      powerConsumption: 2800,
      location: 'Floor 1, Cell D',
      description: 'Arc welding specialist robot',
      productionLineId: productionLines[1].id, // Welding Line B
    },
    {
      name: 'ARM-008',
      model: 'DENSO VM-60B1',
      manufacturer: 'DENSO',
      serialNumber: 'DNS-2024-008',
      status: 'ONLINE' as const,
      installationDate: new Date('2024-08-14'),
      lastMaintenanceAt: new Date('2024-11-10'),
      operationalHours: 520.0,
      maxReach: 705,
      payload: 6,
      repeatability: 0.015,
      ipRating: 'IP40',
      voltage: 100,
      powerConsumption: 750,
      location: 'Floor 3, Cell A',
      description: 'High-precision electronics assembly robot',
      productionLineId: productionLines[0].id, // Assembly Line A
    },
    {
      name: 'ARM-009',
      model: 'Epson G10',
      manufacturer: 'Epson',
      serialNumber: 'EPS-2024-009',
      status: 'MAINTENANCE' as const,
      installationDate: new Date('2024-09-05'),
      lastMaintenanceAt: new Date('2024-12-02'),
      operationalHours: 320.0,
      maxReach: 1000,
      payload: 10,
      repeatability: 0.025,
      ipRating: 'IP30',
      voltage: 100,
      powerConsumption: 600,
      location: 'Floor 3, Cell B',
      description: 'SCARA robot for high-speed assembly',
      productionLineId: productionLines[4].id, // Quality Inspection Line E
    },
    {
      name: 'ARM-010',
      model: 'Mitsubishi RV-13F',
      manufacturer: 'Mitsubishi',
      serialNumber: 'MIT-2024-010',
      status: 'ONLINE' as const,
      installationDate: new Date('2024-10-08'),
      lastMaintenanceAt: new Date('2024-11-15'),
      operationalHours: 280.0,
      maxReach: 1418,
      payload: 13,
      repeatability: 0.04,
      ipRating: 'IP54',
      voltage: 200,
      powerConsumption: 2200,
      location: 'Floor 3, Cell C',
      description: 'Versatile industrial robot for material handling',
      productionLineId: productionLines[2].id, // Packaging Line C
    },
    // Additional arms to fill remaining stations - Assembly Line A (2 more)
    {
      name: 'ARM-011',
      model: 'FANUC LR Mate 200iD',
      manufacturer: 'FANUC',
      serialNumber: 'FNC-2024-011',
      status: 'ONLINE' as const,
      installationDate: new Date('2024-08-25'),
      lastMaintenanceAt: new Date('2024-11-05'),
      operationalHours: 640.0,
      maxReach: 717,
      payload: 7,
      repeatability: 0.02,
      ipRating: 'IP67',
      voltage: 200,
      powerConsumption: 1200,
      location: 'Floor 1, Cell E',
      description: 'Compact assembly robot for precise component placement',
      productionLineId: productionLines[0].id, // Assembly Line A
    },
    {
      name: 'ARM-012',
      model: 'KUKA KR 6 R700',
      manufacturer: 'KUKA',
      serialNumber: 'KUKA-2024-012',
      status: 'ONLINE' as const,
      installationDate: new Date('2024-09-10'),
      lastMaintenanceAt: new Date('2024-11-18'),
      operationalHours: 520.0,
      maxReach: 706,
      payload: 6,
      repeatability: 0.03,
      ipRating: 'IP65',
      voltage: 230,
      powerConsumption: 1100,
      location: 'Floor 1, Cell F',
      description: 'Agile robot for small parts assembly',
      productionLineId: productionLines[0].id, // Assembly Line A
    },
    // Additional arms for Welding Line B (2 more)
    {
      name: 'ARM-013',
      model: 'FANUC Arc Mate 100iC',
      manufacturer: 'FANUC',
      serialNumber: 'FNC-2024-013',
      status: 'ONLINE' as const,
      installationDate: new Date('2024-07-15'),
      lastMaintenanceAt: new Date('2024-10-20'),
      operationalHours: 890.0,
      maxReach: 1420,
      payload: 12,
      repeatability: 0.08,
      ipRating: 'IP67',
      voltage: 220,
      powerConsumption: 2400,
      location: 'Floor 1, Cell E',
      description: 'Arc welding robot with through-arm cabling',
      productionLineId: productionLines[1].id, // Welding Line B
    },
    {
      name: 'ARM-014',
      model: 'Yaskawa Motoman MA1440',
      manufacturer: 'Yaskawa',
      serialNumber: 'YAS-2024-014',
      status: 'ONLINE' as const,
      installationDate: new Date('2024-08-05'),
      lastMaintenanceAt: new Date('2024-11-12'),
      operationalHours: 745.0,
      maxReach: 1440,
      payload: 6,
      repeatability: 0.06,
      ipRating: 'IP67',
      voltage: 200,
      powerConsumption: 1900,
      location: 'Floor 1, Cell F',
      description: 'Welding robot for automotive applications',
      productionLineId: productionLines[1].id, // Welding Line B
    },
    // Additional arms for Packaging Line C (3 more)
    {
      name: 'ARM-015',
      model: 'ABB IRB 460',
      manufacturer: 'ABB',
      serialNumber: 'ABB-2024-015',
      status: 'ONLINE' as const,
      installationDate: new Date('2024-09-20'),
      lastMaintenanceAt: new Date('2024-11-25'),
      operationalHours: 480.0,
      maxReach: 2400,
      payload: 110,
      repeatability: 0.05,
      ipRating: 'IP67',
      voltage: 400,
      powerConsumption: 7200,
      location: 'Floor 2, Cell D',
      description: 'High-speed palletizing robot for packaging',
      productionLineId: productionLines[2].id, // Packaging Line C
    },
    {
      name: 'ARM-016',
      model: 'FANUC M-410iB',
      manufacturer: 'FANUC',
      serialNumber: 'FNC-2024-016',
      status: 'ONLINE' as const,
      installationDate: new Date('2024-09-25'),
      lastMaintenanceAt: new Date('2024-11-28'),
      operationalHours: 460.0,
      maxReach: 2050,
      payload: 140,
      repeatability: 0.2,
      ipRating: 'IP67',
      voltage: 220,
      powerConsumption: 8500,
      location: 'Floor 2, Cell E',
      description: 'Heavy-duty palletizing robot',
      productionLineId: productionLines[2].id, // Packaging Line C
    },
    {
      name: 'ARM-017',
      model: 'KUKA KR 120 R2700',
      manufacturer: 'KUKA',
      serialNumber: 'KUKA-2024-017',
      status: 'ONLINE' as const,
      installationDate: new Date('2024-10-01'),
      lastMaintenanceAt: new Date('2024-11-30'),
      operationalHours: 420.0,
      maxReach: 2696,
      payload: 120,
      repeatability: 0.06,
      ipRating: 'IP65',
      voltage: 230,
      powerConsumption: 7800,
      location: 'Floor 2, Cell F',
      description: 'Large payload robot for package handling',
      productionLineId: productionLines[2].id, // Packaging Line C
    },
    // Additional arms for Material Handling Line D (4 more)
    {
      name: 'ARM-018',
      model: 'ABB IRB 6700-300',
      manufacturer: 'ABB',
      serialNumber: 'ABB-2024-018',
      status: 'ONLINE' as const,
      installationDate: new Date('2024-06-10'),
      lastMaintenanceAt: new Date('2024-10-25'),
      operationalHours: 980.0,
      maxReach: 2700,
      payload: 300,
      repeatability: 0.08,
      ipRating: 'IP67',
      voltage: 400,
      powerConsumption: 12000,
      location: 'Floor 2, Cell D',
      description: 'Heavy-duty material handling for large components',
      productionLineId: productionLines[3].id, // Material Handling Line D
    },
    {
      name: 'ARM-019',
      model: 'KUKA KR 500 R2830',
      manufacturer: 'KUKA',
      serialNumber: 'KUKA-2024-019',
      status: 'MAINTENANCE' as const,
      installationDate: new Date('2024-06-20'),
      lastMaintenanceAt: new Date('2024-12-05'),
      operationalHours: 920.0,
      maxReach: 2826,
      payload: 500,
      repeatability: 0.06,
      ipRating: 'IP65',
      voltage: 230,
      powerConsumption: 15000,
      location: 'Floor 2, Cell E',
      description: 'Ultra-heavy payload robot for material transport',
      productionLineId: productionLines[3].id, // Material Handling Line D
    },
    {
      name: 'ARM-020',
      model: 'Yaskawa Motoman MH600',
      manufacturer: 'Yaskawa',
      serialNumber: 'YAS-2024-020',
      status: 'ONLINE' as const,
      installationDate: new Date('2024-07-01'),
      lastMaintenanceAt: new Date('2024-11-08'),
      operationalHours: 870.0,
      maxReach: 3700,
      payload: 600,
      repeatability: 0.5,
      ipRating: 'IP67',
      voltage: 200,
      powerConsumption: 16000,
      location: 'Floor 2, Cell F',
      description: 'Extra large payload robot for heavy material handling',
      productionLineId: productionLines[3].id, // Material Handling Line D
    },
    {
      name: 'ARM-021',
      model: 'FANUC M-2000iA',
      manufacturer: 'FANUC',
      serialNumber: 'FNC-2024-021',
      status: 'ONLINE' as const,
      installationDate: new Date('2024-07-10'),
      lastMaintenanceAt: new Date('2024-11-15'),
      operationalHours: 830.0,
      maxReach: 4683,
      payload: 2300,
      repeatability: 0.35,
      ipRating: 'IP67',
      voltage: 220,
      powerConsumption: 20000,
      location: 'Floor 2, Cell G',
      description: 'Extreme payload robot for heavy industrial material handling',
      productionLineId: productionLines[3].id, // Material Handling Line D
    },
    // Additional arms for Quality Inspection Line E (4 more)
    {
      name: 'ARM-022',
      model: 'DENSO VS087',
      manufacturer: 'DENSO',
      serialNumber: 'DNS-2024-022',
      status: 'ONLINE' as const,
      installationDate: new Date('2024-09-15'),
      lastMaintenanceAt: new Date('2024-11-22'),
      operationalHours: 485.0,
      maxReach: 900,
      payload: 8,
      repeatability: 0.02,
      ipRating: 'IP40',
      voltage: 100,
      powerConsumption: 850,
      location: 'Floor 3, Cell D',
      description: 'High-speed SCARA robot for inspection',
      productionLineId: productionLines[4].id, // Quality Inspection Line E
    },
    {
      name: 'ARM-023',
      model: 'Epson G20',
      manufacturer: 'Epson',
      serialNumber: 'EPS-2024-023',
      status: 'ONLINE' as const,
      installationDate: new Date('2024-09-20'),
      lastMaintenanceAt: new Date('2024-11-26'),
      operationalHours: 465.0,
      maxReach: 1000,
      payload: 20,
      repeatability: 0.015,
      ipRating: 'IP30',
      voltage: 100,
      powerConsumption: 900,
      location: 'Floor 3, Cell E',
      description: 'Precision SCARA for quality verification',
      productionLineId: productionLines[4].id, // Quality Inspection Line E
    },
    {
      name: 'ARM-024',
      model: 'Staubli TS2-60',
      manufacturer: 'Staubli',
      serialNumber: 'STB-2024-024',
      status: 'ONLINE' as const,
      installationDate: new Date('2024-09-28'),
      lastMaintenanceAt: new Date('2024-11-29'),
      operationalHours: 445.0,
      maxReach: 650,
      payload: 5,
      repeatability: 0.01,
      ipRating: 'IP65',
      voltage: 380,
      powerConsumption: 750,
      location: 'Floor 3, Cell F',
      description: 'Ultra-precise SCARA for micro-inspection tasks',
      productionLineId: productionLines[4].id, // Quality Inspection Line E
    },
    {
      name: 'ARM-025',
      model: 'Universal Robots UR5e',
      manufacturer: 'Universal Robots',
      serialNumber: 'UR-2024-025',
      status: 'ONLINE' as const,
      installationDate: new Date('2024-10-05'),
      lastMaintenanceAt: new Date('2024-12-01'),
      operationalHours: 410.0,
      maxReach: 850,
      payload: 5,
      repeatability: 0.03,
      ipRating: 'IP54',
      voltage: 100,
      powerConsumption: 350,
      location: 'Floor 3, Cell G',
      description: 'Collaborative robot for flexible inspection workflows',
      productionLineId: productionLines[4].id, // Quality Inspection Line E
    },
  ];

  // Create robotic arms with servo motors
  const roboticArms: any[] = [];
  let totalServoMotors = 0;

  // Servo motor specifications for different joint positions
  const servoSpecs = {
    J1: { model: 'Servo-1000', torque: 15.5, speed: 3000, current: '3.5A', gearRatio: '100:1', criticality: 'HIGH' },
    J2: { model: 'Servo-1000', torque: 15.5, speed: 3000, current: '3.5A', gearRatio: '100:1', criticality: 'CRITICAL' },
    J3: { model: 'Servo-2000', torque: 12.0, speed: 4000, current: '2.8A', gearRatio: '80:1', criticality: 'HIGH' },
    J4: { model: 'Servo-2000', torque: 12.0, speed: 4000, current: '2.8A', gearRatio: '80:1', criticality: 'MEDIUM' },
    J5: { model: 'Servo-3000', torque: 8.5, speed: 5000, current: '2.2A', gearRatio: '60:1', criticality: 'MEDIUM' },
    J6: { model: 'Servo-3000', torque: 8.5, speed: 5000, current: '2.2A', gearRatio: '60:1', criticality: 'LOW' },
  };

  for (let i = 0; i < armConfigs.length; i++) {
    const armConfig = armConfigs[i];
    
    // Create servo motors for ALL robotic arms (all 10 arms get 6 servos each)
    const shouldCreateServos = true;
    
    const servoMotorsData = shouldCreateServos ? [
            {
              motorId: `${armConfig.serialNumber}-J1`,
              motorName: `${armConfig.name} Joint 1`,
              jointPosition: 'J1',
              model: servoSpecs.J1.model,
              manufacturer: armConfig.manufacturer,
              maxTorque: servoSpecs.J1.torque,
              maxSpeed: servoSpecs.J1.speed,
              ratedVoltage: '24V DC',
              ratedCurrent: '3.5A',
              encoderResolution: '4096 ppr',
              gearRatio: '100:1',
              serialNumber: `${armConfig.serialNumber}-J1-SN`,
              installationDate: armConfig.installationDate,
              expectedLifespanHours: 100000,
              maintenanceIntervalHours: 5000,
              lastMaintenanceDate: new Date('2024-11-01'),
              operatingTempMin: -10,
              operatingTempMax: 60,
              dutyCycle: 'S1',
              maxContinuousLoad: 85,
              vibrationThreshold: 4.5,
              lubricationIntervalHours: 2000,
              warrantyExpiryDate: new Date('2027-01-15'),
              sensorPackageType: 'Temperature + Vibration',
              firmwareVersion: 'v2.5.1',
              digitalTwinId: 'DT-J1-001',
              environmentalProfile: 'Indoor, Climate Controlled',
              criticalityLevel: 'HIGH',
              notes: 'Base rotation joint - critical for overall arm positioning',
            },
            {
              motorId: `${armConfig.serialNumber}-J2`,
              motorName: `${armConfig.name} Joint 2`,
              jointPosition: 'J2',
              model: 'Servo-1000',
              manufacturer: armConfig.manufacturer,
              maxTorque: 15.5,
              maxSpeed: 3000,
              ratedVoltage: '24V DC',
              ratedCurrent: '3.5A',
              encoderResolution: '4096 ppr',
              gearRatio: '100:1',
              serialNumber: `${armConfig.serialNumber}-J2-SN`,
              installationDate: armConfig.installationDate,
              expectedLifespanHours: 100000,
              maintenanceIntervalHours: 5000,
              lastMaintenanceDate: new Date('2024-11-01'),
              operatingTempMin: -10,
              operatingTempMax: 60,
              dutyCycle: 'S1',
              maxContinuousLoad: 90,
              vibrationThreshold: 4.5,
              lubricationIntervalHours: 2000,
              warrantyExpiryDate: new Date('2027-01-15'),
              sensorPackageType: 'Temperature + Vibration',
              firmwareVersion: 'v2.5.1',
              digitalTwinId: 'DT-J2-001',
              environmentalProfile: 'Indoor, Climate Controlled',
              criticalityLevel: 'CRITICAL',
              notes: 'Shoulder joint - handles heavy payload',
            },
            {
              motorId: `${armConfig.serialNumber}-J3`,
              motorName: `${armConfig.name} Joint 3`,
              jointPosition: 'J3',
              model: 'Servo-2000',
              manufacturer: armConfig.manufacturer,
              maxTorque: 12.0,
              maxSpeed: 4000,
              ratedVoltage: '24V DC',
              ratedCurrent: '2.8A',
              encoderResolution: '4096 ppr',
              gearRatio: '80:1',
              serialNumber: `${armConfig.serialNumber}-J3-SN`,
              installationDate: armConfig.installationDate,
              expectedLifespanHours: 120000,
              maintenanceIntervalHours: 6000,
              lastMaintenanceDate: new Date('2024-10-15'),
              operatingTempMin: -10,
              operatingTempMax: 65,
              dutyCycle: 'S2',
              maxContinuousLoad: 80,
              vibrationThreshold: 5.0,
              lubricationIntervalHours: 2500,
              warrantyExpiryDate: new Date('2027-01-15'),
              sensorPackageType: 'Temperature + Vibration + Position',
              firmwareVersion: 'v2.6.0',
              digitalTwinId: 'DT-J3-001',
              environmentalProfile: 'Indoor, Climate Controlled',
              criticalityLevel: 'HIGH',
              notes: 'Elbow joint - provides vertical reach',
            },
            {
              motorId: `${armConfig.serialNumber}-J4`,
              motorName: `${armConfig.name} Joint 4`,
              jointPosition: 'J4',
              model: 'Servo-2000',
              manufacturer: armConfig.manufacturer,
              maxTorque: 12.0,
              maxSpeed: 4000,
              ratedVoltage: '24V DC',
              ratedCurrent: '2.8A',
              encoderResolution: '4096 ppr',
              gearRatio: '80:1',
              serialNumber: `${armConfig.serialNumber}-J4-SN`,
              installationDate: armConfig.installationDate,
              expectedLifespanHours: 120000,
              maintenanceIntervalHours: 6000,
              lastMaintenanceDate: new Date('2024-10-15'),
              operatingTempMin: -10,
              operatingTempMax: 65,
              dutyCycle: 'S3',
              maxContinuousLoad: 75,
              vibrationThreshold: 5.0,
              lubricationIntervalHours: 2500,
              warrantyExpiryDate: new Date('2027-01-15'),
              sensorPackageType: 'Temperature + Vibration',
              firmwareVersion: 'v2.6.0',
              digitalTwinId: 'DT-J4-001',
              environmentalProfile: 'Indoor, Climate Controlled',
              criticalityLevel: 'MEDIUM',
              notes: 'Wrist roll - rotation around arm axis',
            },
            {
              motorId: `${armConfig.serialNumber}-J5`,
              motorName: `${armConfig.name} Joint 5`,
              jointPosition: 'J5',
              model: 'Servo-3000',
              manufacturer: armConfig.manufacturer,
              maxTorque: 8.5,
              maxSpeed: 5000,
              ratedVoltage: '24V DC',
              ratedCurrent: '2.2A',
              encoderResolution: '8192 ppr',
              gearRatio: '60:1',
              serialNumber: `${armConfig.serialNumber}-J5-SN`,
              installationDate: armConfig.installationDate,
              expectedLifespanHours: 150000,
              maintenanceIntervalHours: 7500,
              lastMaintenanceDate: new Date('2024-11-20'),
              operatingTempMin: -5,
              operatingTempMax: 70,
              dutyCycle: 'S1',
              maxContinuousLoad: 70,
              vibrationThreshold: 3.5,
              lubricationIntervalHours: 3000,
              warrantyExpiryDate: new Date('2027-01-15'),
              sensorPackageType: 'High-Precision Position',
              firmwareVersion: 'v3.0.2',
              digitalTwinId: 'DT-J5-001',
              environmentalProfile: 'Indoor, Climate Controlled',
              criticalityLevel: 'MEDIUM',
              notes: 'Wrist pitch - precision positioning',
            },
            {
              motorId: `${armConfig.serialNumber}-J6`,
              motorName: `${armConfig.name} Joint 6`,
              jointPosition: 'J6',
              model: 'Servo-3000',
              manufacturer: armConfig.manufacturer,
              maxTorque: 8.5,
              maxSpeed: 5000,
              ratedVoltage: '24V DC',
              ratedCurrent: '2.2A',
              encoderResolution: '8192 ppr',
              gearRatio: '60:1',
              serialNumber: `${armConfig.serialNumber}-J6-SN`,
              installationDate: armConfig.installationDate,
              expectedLifespanHours: 150000,
              maintenanceIntervalHours: 7500,
              lastMaintenanceDate: new Date('2024-11-20'),
              operatingTempMin: -5,
              operatingTempMax: 70,
              dutyCycle: 'S1',
              maxContinuousLoad: 65,
              vibrationThreshold: 3.0,
              lubricationIntervalHours: 3000,
              warrantyExpiryDate: new Date('2027-01-15'),
              sensorPackageType: 'High-Precision Position',
              firmwareVersion: 'v3.0.2',
              digitalTwinId: 'DT-J6-001',
              environmentalProfile: 'Indoor, Climate Controlled',
              criticalityLevel: 'LOW',
              notes: 'Wrist yaw - tool orientation control',
            },
          ] : [];

    const arm = await prisma.roboticArm.create({
      data: {
        ...armConfig,
        sortOrder: i, // Assign sequential sort order
        servoMotors: {
          create: servoMotorsData,
        },
      },
      include: {
        servoMotors: true,
      },
    });
    roboticArms.push(arm);
    totalServoMotors += arm.servoMotors?.length || 0;
  }

  console.log(`✓ Created ${roboticArms.length} robotic arms`);
  console.log(`✓ Created ${totalServoMotors} servo motors`);

  // Create maintenance records for robotic arms and servo motors
  const maintenanceRecords: any[] = [];
  const maintenanceTypes = ['PREVENTIVE', 'CORRECTIVE', 'EMERGENCY', 'PREDICTIVE', 'INSPECTION'];
  const maintenanceStatuses = ['SCHEDULED', 'IN_PROGRESS', 'COMPLETED', 'OVERDUE'];
  const maintenancePriorities = ['CRITICAL', 'HIGH', 'MEDIUM', 'LOW'];
  const technicians = ['John Smith', 'Maria Garcia', 'Chen Wei', 'Sarah Johnson', 'Ahmed Hassan'];

  // Create maintenance records for each robotic arm
  for (let i = 0; i < roboticArms.length; i++) {
    const arm = roboticArms[i];
    
    // 2-3 maintenance records per robotic arm
    const numRecords = Math.floor(Math.random() * 2) + 2;
    
    for (let j = 0; j < numRecords; j++) {
      const type = maintenanceTypes[Math.floor(Math.random() * maintenanceTypes.length)] as any;
      const status = maintenanceStatuses[Math.floor(Math.random() * maintenanceStatuses.length)] as any;
      const priority = maintenancePriorities[Math.floor(Math.random() * maintenancePriorities.length)] as any;
      const technician = technicians[Math.floor(Math.random() * technicians.length)];
      
      const daysAgo = Math.floor(Math.random() * 90) + 1;
      const scheduledDate = new Date();
      scheduledDate.setDate(scheduledDate.getDate() - daysAgo);
      
      const isCompleted = status === 'COMPLETED';
      const startedAt = isCompleted ? new Date(scheduledDate.getTime() + 60 * 60 * 1000) : null;
      const completedAt = isCompleted ? new Date(startedAt!.getTime() + (Math.random() * 4 + 1) * 60 * 60 * 1000) : null;
      const downtimeHours = completedAt && startedAt ? (completedAt.getTime() - startedAt.getTime()) / (1000 * 60 * 60) : null;
      
      const maintenanceRecord = await prisma.maintenanceRecord.create({
        data: {
          activityId: `MA-${new Date().getFullYear()}-ARM-${String(i + 1).padStart(3, '0')}-${String(j + 1).padStart(2, '0')}`,
          roboticArmId: arm.id,
          equipmentName: arm.name,
          type,
          status,
          priority,
          scheduledDate,
          startedAt,
          completedAt,
          downtimeHours,
          estimatedDowntimeHours: Math.random() * 3 + 1,
          technician,
          description: `${type.toLowerCase().replace('_', ' ')} maintenance for ${arm.name}`,
          notes: isCompleted ? 'Maintenance completed successfully. All systems operational.' : 'Scheduled maintenance activity.',
          issueReported: type === 'EMERGENCY' || type === 'CORRECTIVE' ? 'System performance degradation detected' : null,
          rootCause: isCompleted && (type === 'EMERGENCY' || type === 'CORRECTIVE') ? 'Wear and tear on mechanical components' : null,
          actionsTaken: isCompleted ? 'Replaced worn components, lubricated joints, calibrated sensors' : null,
          partsReplaced: isCompleted ? 'Servo motor bearings, lubricant' : null,
          laborCost: isCompleted ? Math.random() * 500 + 200 : 0,
          partsCost: isCompleted ? Math.random() * 1000 + 300 : 0,
          totalCost: isCompleted ? Math.random() * 1500 + 500 : 0,
          failureOccurred: type === 'EMERGENCY',
          timeToRepairHours: isCompleted ? downtimeHours : null,
          checklistCompleted: isCompleted,
          nextMaintenanceDate: isCompleted ? new Date(completedAt!.getTime() + 90 * 24 * 60 * 60 * 1000) : null,
        },
      });
      maintenanceRecords.push(maintenanceRecord);
    }
    
    // Create maintenance records for each servo motor
    if (arm.servoMotors && arm.servoMotors.length > 0) {
      for (const servo of arm.servoMotors) {
        // 1-2 maintenance records per servo motor
        const numServoRecords = Math.floor(Math.random() * 2) + 1;
        
        for (let k = 0; k < numServoRecords; k++) {
          const type = maintenanceTypes[Math.floor(Math.random() * maintenanceTypes.length)] as any;
          const status = maintenanceStatuses[Math.floor(Math.random() * maintenanceStatuses.length)] as any;
          const priority = maintenancePriorities[Math.floor(Math.random() * maintenancePriorities.length)] as any;
          const technician = technicians[Math.floor(Math.random() * technicians.length)];
          
          const daysAgo = Math.floor(Math.random() * 60) + 1;
          const scheduledDate = new Date();
          scheduledDate.setDate(scheduledDate.getDate() - daysAgo);
          
          const isCompleted = status === 'COMPLETED';
          const startedAt = isCompleted ? new Date(scheduledDate.getTime() + 30 * 60 * 1000) : null;
          const completedAt = isCompleted ? new Date(startedAt!.getTime() + (Math.random() * 2 + 0.5) * 60 * 60 * 1000) : null;
          const downtimeHours = completedAt && startedAt ? (completedAt.getTime() - startedAt.getTime()) / (1000 * 60 * 60) : null;
          
          const maintenanceRecord = await prisma.maintenanceRecord.create({
            data: {
              activityId: `MA-${new Date().getFullYear()}-SERVO-${servo.motorId}-${String(k + 1).padStart(2, '0')}`,
              servoMotorId: servo.id,
              roboticArmId: arm.id,
              equipmentName: servo.motorName,
              type,
              status,
              priority,
              scheduledDate,
              startedAt,
              completedAt,
              downtimeHours,
              estimatedDowntimeHours: Math.random() * 2 + 0.5,
              technician,
              description: `${type.toLowerCase().replace('_', ' ')} maintenance for ${servo.motorName} (${servo.jointPosition})`,
              notes: isCompleted ? 'Servo motor maintenance completed. Performance within acceptable parameters.' : 'Scheduled servo motor check.',
              issueReported: type === 'EMERGENCY' || type === 'CORRECTIVE' ? 'Unusual vibration or temperature detected' : null,
              rootCause: isCompleted && (type === 'EMERGENCY' || type === 'CORRECTIVE') ? 'Bearing wear, lubrication depletion' : null,
              actionsTaken: isCompleted ? 'Replaced bearings, applied fresh lubricant, recalibrated encoder' : null,
              partsReplaced: isCompleted ? 'Motor bearings, encoder calibration kit' : null,
              laborCost: isCompleted ? Math.random() * 200 + 100 : 0,
              partsCost: isCompleted ? Math.random() * 500 + 150 : 0,
              totalCost: isCompleted ? Math.random() * 700 + 250 : 0,
              failureOccurred: type === 'EMERGENCY',
              timeToRepairHours: isCompleted ? downtimeHours : null,
              checklistCompleted: isCompleted,
              nextMaintenanceDate: isCompleted ? new Date(completedAt!.getTime() + 60 * 24 * 60 * 60 * 1000) : null,
            },
          });
          maintenanceRecords.push(maintenanceRecord);
        }
      }
    }
  }

  console.log(`✓ Created ${maintenanceRecords.length} maintenance records`);

  console.log('\n✨ Database seeded successfully!');
  console.log('\n📊 Summary:');
  console.log(`   - ${users.length} users`);
  console.log(`   - ${productionLines.length} production lines`);
  console.log(`   - ${roboticArms.length} robotic arms`);
  console.log(`   - ${totalServoMotors} servo motors (6 per arm)`);
  console.log(`   - ${maintenanceRecords.length} maintenance records`);
  console.log('\n🏭 Production Lines (All stations fully assigned):');
  console.log(`   - Assembly Line A: 5 stations with 5 robotic arms`);
  console.log(`   - Welding Line B: 5 stations with 5 robotic arms`);
  console.log(`   - Packaging Line C: 5 stations with 5 robotic arms`);
  console.log(`   - Material Handling Line D: 5 stations with 5 robotic arms`);
  console.log(`   - Quality Inspection Line E: 5 stations with 5 robotic arms`);
  console.log('\n💡 Production Line Status:');
  console.log(`   - ACTIVE: 4 lines`);
  console.log(`   - MAINTENANCE: 1 line`);
  console.log('\n🤖 Robotic Arm Status:');
  console.log(`   - ONLINE: ${roboticArms.filter(a => a.status === 'ONLINE').length} arms`);
  console.log(`   - MAINTENANCE: ${roboticArms.filter(a => a.status === 'MAINTENANCE').length} arms`);
  console.log(`   - OFFLINE: ${roboticArms.filter(a => a.status === 'OFFLINE').length} arm`);
  console.log(`   - ERROR: ${roboticArms.filter(a => a.status === 'ERROR').length} arm`);
  console.log('\n🔧 Servo Motors:');
  console.log(`   - All ${roboticArms.length} robotic arms: 6 servos each (${totalServoMotors} total)`);
  console.log('\n🔨 Maintenance Records:');
  console.log(`   - Robotic Arms: ~${Math.round(maintenanceRecords.length * 0.3)} records`);
  console.log(`   - Servo Motors: ~${Math.round(maintenanceRecords.length * 0.7)} records`);
}

main()
  .then(async () => {
    await prisma.$disconnect();
  })
  .catch(async (e) => {
    console.error('❌ Error seeding database:', e);
    await prisma.$disconnect();
    process.exit(1);
  });
