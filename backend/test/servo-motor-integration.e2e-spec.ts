import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import { AppModule } from './../src/app.module';
import { PrismaService } from '../src/prisma/prisma.service';

// Note: supertest needs to be installed and imported correctly
// npm install --save-dev supertest @types/supertest
const request = require('supertest');

describe('ServoMotor API Integration Tests (e2e)', () => {
  let app: INestApplication;
  let prisma: PrismaService;
  let testRoboticArmId: string;
  let createdServoMotorIds: string[] = [];

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    app.useGlobalPipes(new ValidationPipe({ transform: true }));
    await app.init();

    prisma = moduleFixture.get<PrismaService>(PrismaService);

    // Create a test robotic arm
    const testArm = await prisma.roboticArm.create({
      data: {
        name: 'Test Robotic Arm for Servo Tests',
        manufacturer: 'Test Manufacturer',
        model: 'TEST-MODEL-X1',
        serialNumber: 'TEST-ARM-SN-001',
        installationDate: new Date('2024-01-01'),
        maxReach: 2000,
        payload: 100,
        repeatability: 0.05,
        voltage: 480,
        powerConsumption: 5000,
        location: 'Test Lab',
        status: 'OFFLINE',
      },
    });
    testRoboticArmId = testArm.id;
  });

  afterAll(async () => {
    // Cleanup: Delete all created servo motors
    if (createdServoMotorIds.length > 0) {
      await prisma.servoMotor.deleteMany({
        where: {
          id: {
            in: createdServoMotorIds,
          },
        },
      });
    }

    // Delete test robotic arm
    if (testRoboticArmId) {
      await prisma.roboticArm.delete({
        where: { id: testRoboticArmId },
      });
    }

    await app.close();
  });

  describe('POST /servo-motors - Required Fields Only', () => {
    it('should create a servo motor with only required fields', async () => {
      const createDto = {
        motorId: 'SM-E2E-001',
        motorName: 'E2E Test Servo Motor',
        roboticArmId: testRoboticArmId,
        jointPosition: 'J1',
        model: 'E2E-MODEL-100',
      };

      const response = await request(app.getHttpServer())
        .post('/servo-motors')
        .send(createDto)
        .expect(201);

      expect(response.body.success).toBe(true);
      expect(response.body.data).toHaveProperty('id');
      expect(response.body.data.motorId).toBe(createDto.motorId);
      expect(response.body.data.motorName).toBe(createDto.motorName);
      expect(response.body.data.roboticArmId).toBe(createDto.roboticArmId);
      expect(response.body.data.jointPosition).toBe(createDto.jointPosition);
      expect(response.body.data.model).toBe(createDto.model);

      createdServoMotorIds.push(response.body.data.id);

      // Verify in database
      const dbRecord = await prisma.servoMotor.findUnique({
        where: { id: response.body.data.id },
      });

      expect(dbRecord).not.toBeNull();
      expect(dbRecord?.motorId).toBe(createDto.motorId);
    });
  });

  describe('POST /servo-motors - All Lifecycle Fields', () => {
    it('should create a servo motor with complete lifecycle and maintenance data', async () => {
      const createDto = {
        motorId: 'SM-E2E-COMPLETE-002',
        motorName: 'Complete Lifecycle Test Servo',
        roboticArmId: testRoboticArmId,
        jointPosition: 'J2',
        model: 'E2E-COMPLETE-200',
        manufacturer: 'E2E Test Manufacturer',
        serialNumber: 'SN-E2E-COMPLETE-12345',
        maxTorque: 175.5,
        maxSpeed: 3500,
        ratedVoltage: '480V AC',
        ratedCurrent: '15A',
        encoderResolution: '22-bit',
        gearRatio: '120:1',
        installationDate: '2024-02-20T00:00:00.000Z',
        // Lifecycle Management
        expectedLifespanHours: 130000,
        maintenanceIntervalHours: 6500,
        lastMaintenanceDate: '2024-11-20T00:00:00.000Z',
        // Operating Conditions
        operatingTempMin: -15,
        operatingTempMax: 65,
        dutyCycle: 'S1',
        maxContinuousLoad: 88,
        // Monitoring
        vibrationThreshold: 4.8,
        lubricationIntervalHours: 2800,
        // Warranty & Advanced
        warrantyExpiryDate: '2027-02-20T00:00:00.000Z',
        sensorPackageType: 'IMU+Temperature+Pressure',
        firmwareVersion: 'v3.1.0',
        digitalTwinId: 'dt-e2e-servo-002',
        environmentalProfile: 'Industrial Clean Room',
        criticalityLevel: 'CRITICAL',
        notes: 'E2E test servo with complete OEM specifications and monitoring',
      };

      const response = await request(app.getHttpServer())
        .post('/servo-motors')
        .send(createDto)
        .expect(201);

      expect(response.body.success).toBe(true);
      expect(response.body.data).toHaveProperty('id');
      expect(response.body.data.motorId).toBe(createDto.motorId);
      
      // Verify lifecycle fields
      expect(response.body.data.expectedLifespanHours).toBe(130000);
      expect(response.body.data.maintenanceIntervalHours).toBe(6500);
      expect(response.body.data.lastMaintenanceDate).toBe('2024-11-20T00:00:00.000Z');
      
      // Verify operating conditions
      expect(response.body.data.operatingTempMin).toBe(-15);
      expect(response.body.data.operatingTempMax).toBe(65);
      expect(response.body.data.dutyCycle).toBe('S1');
      expect(response.body.data.maxContinuousLoad).toBe(88);
      
      // Verify monitoring fields
      expect(response.body.data.vibrationThreshold).toBe(4.8);
      expect(response.body.data.lubricationIntervalHours).toBe(2800);
      
      // Verify warranty & advanced
      expect(response.body.data.warrantyExpiryDate).toBe('2027-02-20T00:00:00.000Z');
      expect(response.body.data.sensorPackageType).toBe('IMU+Temperature+Pressure');
      expect(response.body.data.firmwareVersion).toBe('v3.1.0');
      expect(response.body.data.digitalTwinId).toBe('dt-e2e-servo-002');
      expect(response.body.data.environmentalProfile).toBe('Industrial Clean Room');
      expect(response.body.data.criticalityLevel).toBe('CRITICAL');

      createdServoMotorIds.push(response.body.data.id);

      // Verify all fields persisted in database
      const dbRecord = await prisma.servoMotor.findUnique({
        where: { id: response.body.data.id },
      });

      expect(dbRecord).not.toBeNull();
      expect(dbRecord?.expectedLifespanHours).toBe(130000);
      expect(dbRecord?.dutyCycle).toBe('S1');
      expect(dbRecord?.criticalityLevel).toBe('CRITICAL');
      expect(dbRecord?.vibrationThreshold).toBe(4.8);
      expect(dbRecord?.firmwareVersion).toBe('v3.1.0');
    });
  });

  describe('POST /servo-motors - Validation Tests', () => {
    it('should reject invalid motorId (too short)', async () => {
      const createDto = {
        motorId: 'SM',
        motorName: 'Test',
        roboticArmId: testRoboticArmId,
        jointPosition: 'J1',
        model: 'TEST',
      };

      await request(app.getHttpServer())
        .post('/servo-motors')
        .send(createDto)
        .expect(400);
    });

    it('should reject invalid joint position', async () => {
      const createDto = {
        motorId: 'SM-E2E-INVALID',
        motorName: 'Invalid Joint Test',
        roboticArmId: testRoboticArmId,
        jointPosition: 'J99', // Invalid
        model: 'TEST',
      };

      await request(app.getHttpServer())
        .post('/servo-motors')
        .send(createDto)
        .expect(400);
    });

    it('should reject negative maxTorque', async () => {
      const createDto = {
        motorId: 'SM-E2E-NEG',
        motorName: 'Negative Torque Test',
        roboticArmId: testRoboticArmId,
        jointPosition: 'J1',
        model: 'TEST',
        maxTorque: -50,
      };

      await request(app.getHttpServer())
        .post('/servo-motors')
        .send(createDto)
        .expect(400);
    });

    it('should reject maxContinuousLoad > 100', async () => {
      const createDto = {
        motorId: 'SM-E2E-LOAD',
        motorName: 'Overload Test',
        roboticArmId: testRoboticArmId,
        jointPosition: 'J1',
        model: 'TEST',
        maxContinuousLoad: 150,
      };

      await request(app.getHttpServer())
        .post('/servo-motors')
        .send(createDto)
        .expect(400);
    });
  });

  describe('POST /servo-motors - Different Duty Cycles', () => {
    const dutyCycles = ['S1', 'S2', 'S3', 'S4', 'S5', 'S6', 'S7', 'S8', 'S9'];

    dutyCycles.forEach((cycle) => {
      it(`should create servo motor with duty cycle ${cycle}`, async () => {
        const createDto = {
          motorId: `SM-E2E-DC-${cycle}`,
          motorName: `Duty Cycle ${cycle} Test`,
          roboticArmId: testRoboticArmId,
          jointPosition: 'J3',
          model: 'E2E-DC-MODEL',
          dutyCycle: cycle,
        };

        const response = await request(app.getHttpServer())
          .post('/servo-motors')
          .send(createDto)
          .expect(201);

        expect(response.body.data.dutyCycle).toBe(cycle);
        createdServoMotorIds.push(response.body.data.id);
      });
    });
  });

  describe('POST /servo-motors - Different Criticality Levels', () => {
    const criticalityLevels = ['LOW', 'MEDIUM', 'HIGH', 'CRITICAL'];

    criticalityLevels.forEach((level) => {
      it(`should create servo motor with criticality level ${level}`, async () => {
        const createDto = {
          motorId: `SM-E2E-CL-${level}`,
          motorName: `Criticality ${level} Test`,
          roboticArmId: testRoboticArmId,
          jointPosition: 'J4',
          model: 'E2E-CL-MODEL',
          criticalityLevel: level,
        };

        const response = await request(app.getHttpServer())
          .post('/servo-motors')
          .send(createDto)
          .expect(201);

        expect(response.body.data.criticalityLevel).toBe(level);
        createdServoMotorIds.push(response.body.data.id);
      });
    });
  });

  describe('GET /servo-motors/robotic-arm/:roboticArmId', () => {
    it('should retrieve all servo motors for a robotic arm', async () => {
      // Create multiple servos
      const servoDtos = [
        {
          motorId: 'SM-E2E-GET-1',
          motorName: 'Get Test 1',
          roboticArmId: testRoboticArmId,
          jointPosition: 'J1',
          model: 'GET-TEST',
        },
        {
          motorId: 'SM-E2E-GET-2',
          motorName: 'Get Test 2',
          roboticArmId: testRoboticArmId,
          jointPosition: 'J2',
          model: 'GET-TEST',
        },
      ];

      for (const dto of servoDtos) {
        const response = await request(app.getHttpServer())
          .post('/servo-motors')
          .send(dto)
          .expect(201);
        createdServoMotorIds.push(response.body.data.id);
      }

      // Retrieve all
      const getResponse = await request(app.getHttpServer())
        .get(`/servo-motors/robotic-arm/${testRoboticArmId}`)
        .expect(200);

      expect(getResponse.body.success).toBe(true);
      expect(Array.isArray(getResponse.body.data)).toBe(true);
      expect(getResponse.body.data.length).toBeGreaterThanOrEqual(2);

      const motorIds = getResponse.body.data.map((s: any) => s.motorId);
      expect(motorIds).toContain('SM-E2E-GET-1');
      expect(motorIds).toContain('SM-E2E-GET-2');
    });
  });

  describe('Data Persistence Verification', () => {
    it('should verify all 15 new fields persist correctly in database', async () => {
      const createDto = {
        motorId: 'SM-E2E-PERSIST',
        motorName: 'Persistence Verification Test',
        roboticArmId: testRoboticArmId,
        jointPosition: 'J5',
        model: 'PERSIST-MODEL',
        expectedLifespanHours: 145000,
        maintenanceIntervalHours: 7200,
        lastMaintenanceDate: '2024-12-01T10:00:00.000Z',
        operatingTempMin: -20,
        operatingTempMax: 70,
        dutyCycle: 'S3',
        maxContinuousLoad: 92,
        vibrationThreshold: 5.2,
        lubricationIntervalHours: 3000,
        warrantyExpiryDate: '2027-12-05T00:00:00.000Z',
        sensorPackageType: 'Full IMU Suite',
        firmwareVersion: 'v4.0.0-beta',
        digitalTwinId: 'dt-persist-verify',
        environmentalProfile: 'Extreme Conditions',
        criticalityLevel: 'HIGH',
      };

      const response = await request(app.getHttpServer())
        .post('/servo-motors')
        .send(createDto)
        .expect(201);

      const servoId = response.body.data.id;
      createdServoMotorIds.push(servoId);

      // Query database directly
      const dbRecord = await prisma.servoMotor.findUnique({
        where: { id: servoId },
      });

      // Verify each of the 15 new fields
      expect(dbRecord?.expectedLifespanHours).toBe(145000);
      expect(dbRecord?.maintenanceIntervalHours).toBe(7200);
      expect(dbRecord?.lastMaintenanceDate).toEqual(new Date('2024-12-01T10:00:00.000Z'));
      expect(dbRecord?.operatingTempMin).toBe(-20);
      expect(dbRecord?.operatingTempMax).toBe(70);
      expect(dbRecord?.dutyCycle).toBe('S3');
      expect(dbRecord?.maxContinuousLoad).toBe(92);
      expect(dbRecord?.vibrationThreshold).toBe(5.2);
      expect(dbRecord?.lubricationIntervalHours).toBe(3000);
      expect(dbRecord?.warrantyExpiryDate).toEqual(new Date('2027-12-05T00:00:00.000Z'));
      expect(dbRecord?.sensorPackageType).toBe('Full IMU Suite');
      expect(dbRecord?.firmwareVersion).toBe('v4.0.0-beta');
      expect(dbRecord?.digitalTwinId).toBe('dt-persist-verify');
      expect(dbRecord?.environmentalProfile).toBe('Extreme Conditions');
      expect(dbRecord?.criticalityLevel).toBe('HIGH');

      console.log('✅ All 15 new fields persisted correctly in database');
    });
  });
});
