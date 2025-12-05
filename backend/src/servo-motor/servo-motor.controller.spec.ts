import { Test, TestingModule } from '@nestjs/testing';
import { ServoMotorController } from './servo-motor.controller';
import { ServoMotorService } from './servo-motor.service';
import { CreateServoMotorDto } from './dto/create-servo-motor.dto';

describe('ServoMotorController - Data Insertion', () => {
  let controller: ServoMotorController;
  let service: ServoMotorService;

  // Mock servo motor service
  const mockServoMotorService = {
    create: jest.fn(),
    findAll: jest.fn(),
    findOne: jest.fn(),
    update: jest.fn(),
    remove: jest.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [ServoMotorController],
      providers: [
        {
          provide: ServoMotorService,
          useValue: mockServoMotorService,
        },
      ],
    }).compile();

    controller = module.get<ServoMotorController>(ServoMotorController);
    service = module.get<ServoMotorService>(ServoMotorService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('create - Basic Fields', () => {
    it('should create a servo motor with only required fields', async () => {
      const createDto: CreateServoMotorDto = {
        motorId: 'SM-TEST-001',
        motorName: 'Test Servo Motor',
        roboticArmId: 'test-arm-1',
        jointPosition: 'J1',
        model: 'TEST-MODEL-100',
      };

      const expectedData = {
        id: 'servo-1',
        ...createDto,
        manufacturer: null,
        serialNumber: null,
        maxTorque: null,
        maxSpeed: null,
        ratedVoltage: null,
        ratedCurrent: null,
        encoderResolution: null,
        gearRatio: null,
        installationDate: null,
        notes: null,
        expectedLifespanHours: null,
        maintenanceIntervalHours: null,
        lastMaintenanceDate: null,
        operatingTempMin: null,
        operatingTempMax: null,
        dutyCycle: null,
        maxContinuousLoad: null,
        vibrationThreshold: null,
        lubricationIntervalHours: null,
        warrantyExpiryDate: null,
        sensorPackageType: null,
        firmwareVersion: null,
        digitalTwinId: null,
        environmentalProfile: null,
        criticalityLevel: null,
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      mockServoMotorService.create.mockResolvedValue(expectedData);

      const result = await controller.create(createDto);

      expect(service.create).toHaveBeenCalledWith(createDto);
      expect(result.success).toBe(true);
      expect(result.data).toEqual(expectedData);
      expect(result.data.motorId).toBe('SM-TEST-001');
      expect(result.data.jointPosition).toBe('J1');
    });
  });

  describe('create - Complete Lifecycle Fields', () => {
    it('should create a servo motor with all lifecycle and maintenance fields', async () => {
      const createDto: CreateServoMotorDto = {
        motorId: 'SM-TEST-002',
        motorName: 'Complete Test Servo',
        roboticArmId: 'test-arm-1',
        jointPosition: 'J2',
        model: 'TEST-MODEL-200',
        manufacturer: 'Test Manufacturer',
        serialNumber: 'SN-TEST-12345',
        maxTorque: 150.5,
        maxSpeed: 3000,
        ratedVoltage: '480V AC',
        ratedCurrent: '12A',
        encoderResolution: '20-bit',
        gearRatio: '100:1',
        installationDate: '2024-01-15T00:00:00.000Z',
        // Lifecycle fields
        expectedLifespanHours: 120000,
        maintenanceIntervalHours: 6000,
        lastMaintenanceDate: '2024-11-01T00:00:00.000Z',
        // Operating conditions
        operatingTempMin: -10,
        operatingTempMax: 60,
        dutyCycle: 'S1',
        maxContinuousLoad: 85,
        // Monitoring
        vibrationThreshold: 4.5,
        lubricationIntervalHours: 2500,
        // Warranty & Advanced
        warrantyExpiryDate: '2027-01-15T00:00:00.000Z',
        sensorPackageType: 'IMU+Temperature',
        firmwareVersion: 'v2.8.1',
        digitalTwinId: 'dt-servo-002',
        environmentalProfile: 'Industrial Heavy Duty',
        criticalityLevel: 'CRITICAL',
        notes: 'Test servo with complete OEM specifications',
      };

      const expectedData = {
        id: 'servo-2',
        ...createDto,
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      mockServoMotorService.create.mockResolvedValue(expectedData);

      const result = await controller.create(createDto);

      expect(service.create).toHaveBeenCalledWith(createDto);
      expect(result.success).toBe(true);
      expect(result.data.expectedLifespanHours).toBe(120000);
      expect(result.data.maintenanceIntervalHours).toBe(6000);
      expect(result.data.dutyCycle).toBe('S1');
      expect(result.data.criticalityLevel).toBe('CRITICAL');
      expect(result.data.vibrationThreshold).toBe(4.5);
    });
  });

  describe('create - Validation Tests', () => {
    it('should handle different joint positions', async () => {
      const jointPositions = ['J1', 'J2', 'J3', 'J4', 'J5', 'J6'];

      for (const position of jointPositions) {
        const createDto: CreateServoMotorDto = {
          motorId: `SM-TEST-${position}`,
          motorName: `Test ${position}`,
          roboticArmId: 'test-arm-1',
          jointPosition: position,
          model: 'TEST-MODEL',
        };

        const expectedData = {
          id: 'servo-test',
          ...createDto,
          createdAt: new Date(),
          updatedAt: new Date(),
        };

        mockServoMotorService.create.mockResolvedValue(expectedData);

        const result = await controller.create(createDto);
        expect(result.data.jointPosition).toBe(position);
      }
    });

    it('should handle different duty cycles', async () => {
      const dutyCycles = ['S1', 'S2', 'S3', 'S4', 'S5', 'S6', 'S7', 'S8', 'S9'];

      for (const cycle of dutyCycles) {
        const createDto: CreateServoMotorDto = {
          motorId: `SM-TEST-DC-${cycle}`,
          motorName: `Test Duty Cycle ${cycle}`,
          roboticArmId: 'test-arm-1',
          jointPosition: 'J1',
          model: 'TEST-MODEL',
          dutyCycle: cycle,
        };

        const expectedData = {
          id: 'servo-test',
          ...createDto,
          createdAt: new Date(),
          updatedAt: new Date(),
        };

        mockServoMotorService.create.mockResolvedValue(expectedData);

        const result = await controller.create(createDto);
        expect(result.data.dutyCycle).toBe(cycle);
      }
    });

    it('should handle different criticality levels', async () => {
      const criticalityLevels = ['LOW', 'MEDIUM', 'HIGH', 'CRITICAL'];

      for (const level of criticalityLevels) {
        const createDto: CreateServoMotorDto = {
          motorId: `SM-TEST-CL-${level}`,
          motorName: `Test Criticality ${level}`,
          roboticArmId: 'test-arm-1',
          jointPosition: 'J1',
          model: 'TEST-MODEL',
          criticalityLevel: level,
        };

        const expectedData = {
          id: 'servo-test',
          ...createDto,
          createdAt: new Date(),
          updatedAt: new Date(),
        };

        mockServoMotorService.create.mockResolvedValue(expectedData);

        const result = await controller.create(createDto);
        expect(result.data.criticalityLevel).toBe(level);
      }
    });
  });

  describe('create - Numeric Field Ranges', () => {
    it('should handle boundary values for numeric fields', async () => {
      const createDto: CreateServoMotorDto = {
        motorId: 'SM-TEST-BOUNDS',
        motorName: 'Boundary Test Servo',
        roboticArmId: 'test-arm-1',
        jointPosition: 'J3',
        model: 'TEST-MODEL',
        maxTorque: 0, // Minimum
        maxSpeed: 10000, // High value
        expectedLifespanHours: 200000, // Maximum lifespan
        maintenanceIntervalHours: 1000, // Minimum interval
        operatingTempMin: -40, // Extreme cold
        operatingTempMax: 85, // Extreme heat
        maxContinuousLoad: 100, // Maximum load
        vibrationThreshold: 10.0, // High threshold
        lubricationIntervalHours: 500, // Frequent lubrication
      };

      const expectedData = {
        id: 'servo-test',
        ...createDto,
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      mockServoMotorService.create.mockResolvedValue(expectedData);

      const result = await controller.create(createDto);

      expect(result.data.maxTorque).toBe(0);
      expect(result.data.maxSpeed).toBe(10000);
      expect(result.data.operatingTempMin).toBe(-40);
      expect(result.data.operatingTempMax).toBe(85);
      expect(result.data.maxContinuousLoad).toBe(100);
    });
  });

  describe('create - Date Fields', () => {
    it('should handle all date fields correctly', async () => {
      const installDate = '2023-06-01T00:00:00.000Z';
      const lastMaintenance = '2024-10-15T00:00:00.000Z';
      const warrantyExpiry = '2026-06-01T00:00:00.000Z';

      const createDto: CreateServoMotorDto = {
        motorId: 'SM-TEST-DATES',
        motorName: 'Date Test Servo',
        roboticArmId: 'test-arm-1',
        jointPosition: 'J4',
        model: 'TEST-MODEL',
        installationDate: installDate,
        lastMaintenanceDate: lastMaintenance,
        warrantyExpiryDate: warrantyExpiry,
      };

      const expectedData = {
        id: 'servo-test',
        ...createDto,
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      mockServoMotorService.create.mockResolvedValue(expectedData);

      const result = await controller.create(createDto);

      expect(result.data.installationDate).toBe(installDate);
      expect(result.data.lastMaintenanceDate).toBe(lastMaintenance);
      expect(result.data.warrantyExpiryDate).toBe(warrantyExpiry);
    });
  });

  describe('create - String Length Validation', () => {
    it('should handle string fields with various lengths', async () => {
      const createDto: CreateServoMotorDto = {
        motorId: 'SM-1', // Minimum length (4 chars)
        motorName: 'ABC', // Minimum length (3 chars)
        roboticArmId: 'test-arm-1',
        jointPosition: 'J5',
        model: 'MD', // Minimum length (2 chars)
        serialNumber: 'SN-VERY-LONG-SERIAL-NUMBER-WITH-MANY-CHARACTERS-12345678',
        firmwareVersion: 'v10.25.3-beta.1+build.12345',
        digitalTwinId: 'dt-' + 'x'.repeat(50), // Long ID
        environmentalProfile: 'Very detailed environmental profile with specific conditions and requirements for operation',
        notes: 'Extensive notes field with detailed information about the servo motor configuration, installation procedures, maintenance history, and operational characteristics that span multiple lines and provide comprehensive documentation.',
      };

      const expectedData = {
        id: 'servo-test',
        ...createDto,
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      mockServoMotorService.create.mockResolvedValue(expectedData);

      const result = await controller.create(createDto);

      expect(result.data.motorId).toBe('SM-1');
      expect(result.data.serialNumber?.length).toBeGreaterThan(20);
      expect(result.data.notes?.length).toBeGreaterThan(100);
    });
  });

  describe('Integration Scenarios', () => {
    it('should create multiple servo motors for a robotic arm', async () => {
      const roboticArmId = 'test-arm-1';
      const servoMotors: CreateServoMotorDto[] = [
        {
          motorId: 'SM-ARM1-J1',
          motorName: 'Base Joint Motor',
          roboticArmId,
          jointPosition: 'J1',
          model: 'SM-1000',
          maxTorque: 200,
          criticalityLevel: 'CRITICAL',
        },
        {
          motorId: 'SM-ARM1-J2',
          motorName: 'Shoulder Joint Motor',
          roboticArmId,
          jointPosition: 'J2',
          model: 'SM-1000',
          maxTorque: 180,
          criticalityLevel: 'HIGH',
        },
        {
          motorId: 'SM-ARM1-J3',
          motorName: 'Elbow Joint Motor',
          roboticArmId,
          jointPosition: 'J3',
          model: 'SM-800',
          maxTorque: 150,
          criticalityLevel: 'HIGH',
        },
      ];

      for (let i = 0; i < servoMotors.length; i++) {
        const expectedData = {
          id: `servo-${i + 1}`,
          ...servoMotors[i],
          createdAt: new Date(),
          updatedAt: new Date(),
        };

        mockServoMotorService.create.mockResolvedValue(expectedData);

        const result = await controller.create(servoMotors[i]);
        expect(result.data.roboticArmId).toBe(roboticArmId);
        expect(result.data.jointPosition).toBe(servoMotors[i].jointPosition);
      }

      expect(service.create).toHaveBeenCalledTimes(3);
    });
  });
});
