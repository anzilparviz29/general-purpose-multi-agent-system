import { PrismaClient } from '../src/generated/prisma';

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Seeding database...');

  // Clear existing data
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

  // Create sample robotic arms
  const roboticArms = await Promise.all([
    prisma.roboticArm.create({
      data: {
        name: 'ARM-001',
        model: 'FANUC M-20iA',
        manufacturer: 'FANUC',
        serialNumber: 'FNC-2024-001',
        status: 'ONLINE',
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
    }),
    prisma.roboticArm.create({
      data: {
        name: 'ARM-002',
        model: 'KUKA KR 10 R1100',
        manufacturer: 'KUKA',
        serialNumber: 'KUKA-2024-002',
        status: 'ONLINE',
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
    }),
    prisma.roboticArm.create({
      data: {
        name: 'ARM-003',
        model: 'ABB IRB 6700',
        manufacturer: 'ABB',
        serialNumber: 'ABB-2024-003',
        status: 'MAINTENANCE',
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
    }),
    prisma.roboticArm.create({
      data: {
        name: 'ARM-004',
        model: 'Universal Robots UR10e',
        manufacturer: 'Universal Robots',
        serialNumber: 'UR-2024-004',
        status: 'OFFLINE',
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
    }),
    prisma.roboticArm.create({
      data: {
        name: 'ARM-005',
        model: 'Yaskawa Motoman GP8',
        manufacturer: 'Yaskawa',
        serialNumber: 'YAS-2024-005',
        status: 'ERROR',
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
    }),
  ]);
  console.log(`✓ Created ${roboticArms.length} robotic arms`);

  console.log('\n✨ Database seeded successfully!');
  console.log('\n📊 Summary:');
  console.log(`   - ${users.length} users`);
  console.log(`   - ${roboticArms.length} robotic arms`);
  console.log('\n💡 Status distribution:');
  console.log(`   - ONLINE: 2 arms`);
  console.log(`   - MAINTENANCE: 1 arm`);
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
