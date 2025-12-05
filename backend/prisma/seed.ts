import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Seeding database...');

  // Clear existing data
  await prisma.servoMotor.deleteMany();
  await prisma.roboticArm.deleteMany();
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

  // Robotic arm configurations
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
    },
  ];

  // Create robotic arms with servo motors
  const roboticArms: any[] = [];
  let totalServoMotors = 0;

  for (let i = 0; i < armConfigs.length; i++) {
    const armConfig = armConfigs[i];
    const arm = await prisma.roboticArm.create({
      data: {
        ...armConfig,
        sortOrder: i, // Assign sequential sort order
        servoMotors: {
          create: [
            {
              motorId: `${armConfig.serialNumber}-J1`,
              motorName: `${armConfig.name} Joint 1`,
              jointPosition: 'J1',
              model: 'Servo-1000',
              manufacturer: armConfig.manufacturer,
              maxTorque: 15.5,
              maxSpeed: 3000,
              ratedVoltage: '24V DC',
              ratedCurrent: '3.5A',
              encoderResolution: '4096 ppr',
              gearRatio: '100:1',
              serialNumber: `${armConfig.serialNumber}-J1-SN`,
              installationDate: armConfig.installationDate,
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
            },
          ],
        },
      },
      include: {
        servoMotors: true,
      },
    });
    roboticArms.push(arm);
    totalServoMotors += arm.servoMotors.length;
  }

  console.log(`✓ Created ${roboticArms.length} robotic arms`);
  console.log(`✓ Created ${totalServoMotors} servo motors (6 per arm)`);

  console.log('\n✨ Database seeded successfully!');
  console.log('\n📊 Summary:');
  console.log(`   - ${users.length} users`);
  console.log(`   - ${roboticArms.length} robotic arms`);
  console.log(`   - ${totalServoMotors} servo motors`);
  console.log('\n💡 Status distribution:');
  console.log(`   - ONLINE: 6 arms`);
  console.log(`   - MAINTENANCE: 2 arms`);
  console.log(`   - OFFLINE: 1 arm`);
  console.log(`   - ERROR: 1 arm`);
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
