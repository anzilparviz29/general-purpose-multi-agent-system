import { Test, TestingModule } from '@nestjs/testing';
import { RoboticArmService } from './robotic-arm.service';
import { PrismaService } from '../prisma/prisma.service';
import { ConflictException, NotFoundException } from '@nestjs/common';
import { CreateRoboticArmDto } from './dto/create-robotic-arm.dto';
import { ArmStatus } from './enums/arm-status.enum';

/**
 * Unit tests for RoboticArmService
 * Demonstrates testing best practices with mocking
 */
describe('RoboticArmService', () => {
  let service: RoboticArmService;
  let prismaService: PrismaService;

  const mockPrismaService = {
    roboticArm: {
      create: jest.fn(),
      findMany: jest.fn(),
      findUnique: jest.fn(),
      update: jest.fn(),
    },
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        RoboticArmService,
        {
          provide: PrismaService,
          useValue: mockPrismaService,
        },
      ],
    }).compile();

    service = module.get<RoboticArmService>(RoboticArmService);
    prismaService = module.get<PrismaService>(PrismaService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('create', () => {
    it('should create a robotic arm successfully', async () => {
      const createDto: CreateRoboticArmDto = {
        name: 'ARM-001',
        model: 'FANUC M-20iA',
        manufacturer: 'FANUC',
        serialNumber: 'FNC-2024-001',
        installationDate: '2024-01-15T00:00:00Z',
        maxReach: 1813,
        payload: 20,
        repeatability: 0.08,
        voltage: 220,
        powerConsumption: 3500,
        location: 'Floor 1, Cell A',
      };

      const expectedResult = {
        id: 'test-id',
        ...createDto,
        status: 'OFFLINE',
        operationalHours: 0,
        lastMaintenanceAt: null,
        ipRating: null,
        description: null,
        createdAt: new Date(),
        updatedAt: new Date(),
        installationDate: new Date(createDto.installationDate),
      };

      mockPrismaService.roboticArm.create.mockResolvedValue(expectedResult);

      const result = await service.create(createDto);

      expect(result).toBeDefined();
      expect(result.name).toBe(createDto.name);
      expect(mockPrismaService.roboticArm.create).toHaveBeenCalledTimes(1);
    });

    it('should throw ConflictException for duplicate name', async () => {
      const createDto: CreateRoboticArmDto = {
        name: 'ARM-001',
        model: 'FANUC M-20iA',
        manufacturer: 'FANUC',
        serialNumber: 'FNC-2024-001',
        installationDate: '2024-01-15T00:00:00Z',
        maxReach: 1813,
        payload: 20,
        repeatability: 0.08,
        voltage: 220,
        powerConsumption: 3500,
        location: 'Floor 1, Cell A',
      };

      mockPrismaService.roboticArm.create.mockRejectedValue({
        code: 'P2002',
        meta: { target: ['name'] },
      });

      await expect(service.create(createDto)).rejects.toThrow(
        ConflictException,
      );
    });
  });

  describe('findOne', () => {
    it('should return a robotic arm by ID', async () => {
      const mockArm = {
        id: 'test-id',
        name: 'ARM-001',
        model: 'FANUC M-20iA',
        manufacturer: 'FANUC',
        serialNumber: 'FNC-2024-001',
        status: 'ONLINE',
        installationDate: new Date(),
        lastMaintenanceAt: null,
        operationalHours: 100,
        maxReach: 1813,
        payload: 20,
        repeatability: 0.08,
        ipRating: 'IP67',
        voltage: 220,
        powerConsumption: 3500,
        location: 'Floor 1, Cell A',
        description: null,
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      mockPrismaService.roboticArm.findUnique.mockResolvedValue(mockArm);

      const result = await service.findOne('test-id');

      expect(result).toBeDefined();
      expect(result.id).toBe('test-id');
      expect(mockPrismaService.roboticArm.findUnique).toHaveBeenCalledWith({
        where: { id: 'test-id' },
      });
    });

    it('should throw NotFoundException when robotic arm not found', async () => {
      mockPrismaService.roboticArm.findUnique.mockResolvedValue(null);

      await expect(service.findOne('non-existent-id')).rejects.toThrow(
        NotFoundException,
      );
    });
  });

  describe('findAll', () => {
    it('should return all robotic arms', async () => {
      const mockArms = [
        {
          id: 'test-id-1',
          name: 'ARM-001',
          status: 'ONLINE',
          location: 'Floor 1',
          // ... other fields
        },
        {
          id: 'test-id-2',
          name: 'ARM-002',
          status: 'OFFLINE',
          location: 'Floor 2',
          // ... other fields
        },
      ];

      mockPrismaService.roboticArm.findMany.mockResolvedValue(mockArms);

      const result = await service.findAll();

      expect(result).toHaveLength(2);
      expect(mockPrismaService.roboticArm.findMany).toHaveBeenCalled();
    });

    it('should filter by status', async () => {
      const mockArms = [
        {
          id: 'test-id-1',
          name: 'ARM-001',
          status: 'ONLINE',
          location: 'Floor 1',
          // ... other fields
        },
      ];

      mockPrismaService.roboticArm.findMany.mockResolvedValue(mockArms);

      const result = await service.findAll('ONLINE');

      expect(result).toHaveLength(1);
      expect(mockPrismaService.roboticArm.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({ status: 'ONLINE' }),
        }),
      );
    });
  });
});
