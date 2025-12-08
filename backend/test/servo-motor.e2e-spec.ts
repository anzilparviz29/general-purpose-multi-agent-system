import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import request from 'supertest';
import { AppModule } from '../src/app.module';
import { PrismaService } from '../src/prisma/prisma.service';

describe('ServoMotor API (e2e)', () => {
  let app: INestApplication;
  let prisma: PrismaService;
  let testRoboticArmId: string;
  let testServoMotorId: string;

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    
    // Apply the same global validation pipe as in main.ts
    app.useGlobalPipes(
      new ValidationPipe({
        whitelist: true,
        forbidNonWhitelisted: true,
        transform: true,
      }),
    );

    await app.init();

    prisma = app.get<PrismaService>(PrismaService);

    // Create a test robotic arm for servo motor tests
    const testArm = await prisma.roboticArm.create({
      data: {
        name: 'Test Arm for Servo E2E',
        model: 'Test Model',
        manufacturer: 'Test Manufacturer',
        serialNumber: 'TEST-SERVO-ARM-001',
        installationDate: new Date('2025-01-01'),
        maxReach: 2000,
        payload: 150,
        repeatability: 0.05,
        voltage: 400,
        powerConsumption: 5000,
        location: 'Test Lab',
      },
    });
    testRoboticArmId = testArm.id;
  });

  afterAll(async () => {
    // Clean up test data
    if (testRoboticArmId) {
      await prisma.servoMotor.deleteMany({
        where: { roboticArmId: testRoboticArmId },
      });
      await prisma.roboticArm.delete({
        where: { id: testRoboticArmId },
      });
    }
    await app.close();
  });

  describe('POST /servo-motors', () => {
    it('should create a new servo motor with all fields', () => {
      return request(app.getHttpServer())
        .post('/servo-motors')
        .send({
          motorId: 'SM-TEST-001',
          motorName: 'Test Servo Motor 1',
          roboticArmId: testRoboticArmId,
          jointPosition: 'J1',
          model: 'Yaskawa SGM7G',
          manufacturer: 'Yaskawa',
          maxTorque: 20,
          maxSpeed: 180,
          ratedVoltage: '24V DC',
          ratedCurrent: '3.5A',
          encoderResolution: '4096 ppr',
          gearRatio: '100:1',
          serialNumber: 'YSK-2025-001',
          installationDate: '2025-12-01T00:00:00.000Z',
          notes: 'Test servo motor for e2e testing',
        })
        .expect(201)
        .expect((res) => {
          expect(res.body.success).toBe(true);
          expect(res.body.data).toHaveProperty('id');
          expect(res.body.data.motorId).toBe('SM-TEST-001');
          expect(res.body.data.motorName).toBe('Test Servo Motor 1');
          expect(res.body.data.jointPosition).toBe('J1');
          testServoMotorId = res.body.data.id;
        });
    });

    it('should create a servo motor with only required fields', () => {
      return request(app.getHttpServer())
        .post('/servo-motors')
        .send({
          motorId: 'SM-TEST-002',
          motorName: 'Test Servo Motor 2',
          roboticArmId: testRoboticArmId,
          jointPosition: 'J2',
          model: 'Basic Model',
        })
        .expect(201)
        .expect((res) => {
          expect(res.body.success).toBe(true);
          expect(res.body.data).toHaveProperty('id');
          expect(res.body.data.motorId).toBe('SM-TEST-002');
          expect(res.body.data.manufacturer).toBeNull();
          expect(res.body.data.maxTorque).toBeNull();
        });
    });

    it('should fail when required fields are missing', () => {
      return request(app.getHttpServer())
        .post('/servo-motors')
        .send({
          motorName: 'Incomplete Motor',
          // Missing motorId, roboticArmId, jointPosition, model
        })
        .expect(400)
        .expect((res) => {
          expect(res.body.message).toBeDefined();
          expect(Array.isArray(res.body.message)).toBe(true);
        });
    });

    it('should fail with invalid joint position', () => {
      return request(app.getHttpServer())
        .post('/servo-motors')
        .send({
          motorId: 'SM-TEST-INVALID',
          motorName: 'Invalid Joint Motor',
          roboticArmId: testRoboticArmId,
          jointPosition: 'J7', // Invalid - only J1-J6 allowed
          model: 'Test Model',
        })
        .expect(400)
        .expect((res) => {
          expect(res.body.message).toBeDefined();
          expect(res.body.message.some((msg: string) => 
            msg.includes('Joint position')
          )).toBe(true);
        });
    });

    it('should fail with invalid encoder resolution format', () => {
      return request(app.getHttpServer())
        .post('/servo-motors')
        .send({
          motorId: 'SM-TEST-003',
          motorName: 'Bad Encoder Motor',
          roboticArmId: testRoboticArmId,
          jointPosition: 'J3',
          model: 'Test Model',
          encoderResolution: 'invalid', // Should be like "4096 ppr"
        })
        .expect(400)
        .expect((res) => {
          expect(res.body.message).toBeDefined();
          expect(res.body.message.some((msg: string) => 
            msg.includes('Encoder resolution')
          )).toBe(true);
        });
    });

    it('should fail with duplicate motorId', () => {
      return request(app.getHttpServer())
        .post('/servo-motors')
        .send({
          motorId: 'SM-TEST-001', // Duplicate
          motorName: 'Duplicate Motor',
          roboticArmId: testRoboticArmId,
          jointPosition: 'J4',
          model: 'Test Model',
        })
        .expect(409)
        .expect((res) => {
          expect(res.body.message).toContain('already exists');
        });
    });

    it('should fail with non-existent roboticArmId', () => {
      return request(app.getHttpServer())
        .post('/servo-motors')
        .send({
          motorId: 'SM-TEST-ORPHAN',
          motorName: 'Orphan Motor',
          roboticArmId: 'non-existent-id',
          jointPosition: 'J1',
          model: 'Test Model',
        })
        .expect(404)
        .expect((res) => {
          expect(res.body.message).toContain('Robotic arm');
          expect(res.body.message).toContain('not found');
        });
    });
  });

  describe('GET /servo-motors', () => {
    it('should get all servo motors', () => {
      return request(app.getHttpServer())
        .get('/servo-motors')
        .expect(200)
        .expect((res) => {
          expect(res.body.success).toBe(true);
          expect(Array.isArray(res.body.data)).toBe(true);
          expect(res.body.count).toBeGreaterThan(0);
        });
    });

    it('should filter servo motors by roboticArmId', () => {
      return request(app.getHttpServer())
        .get(`/servo-motors?roboticArmId=${testRoboticArmId}`)
        .expect(200)
        .expect((res) => {
          expect(res.body.success).toBe(true);
          expect(Array.isArray(res.body.data)).toBe(true);
          res.body.data.forEach((motor: any) => {
            expect(motor.roboticArmId).toBe(testRoboticArmId);
          });
        });
    });
  });

  describe('GET /servo-motors/:id', () => {
    it('should get a servo motor by id', () => {
      return request(app.getHttpServer())
        .get(`/servo-motors/${testServoMotorId}`)
        .expect(200)
        .expect((res) => {
          expect(res.body.success).toBe(true);
          expect(res.body.data.id).toBe(testServoMotorId);
          expect(res.body.data.motorId).toBe('SM-TEST-001');
        });
    });

    it('should return 404 for non-existent servo motor', () => {
      return request(app.getHttpServer())
        .get('/servo-motors/non-existent-id')
        .expect(404)
        .expect((res) => {
          expect(res.body.message).toContain('not found');
        });
    });
  });

  describe('GET /servo-motors/robotic-arm/:roboticArmId', () => {
    it('should get all servo motors for a robotic arm', () => {
      return request(app.getHttpServer())
        .get(`/servo-motors/robotic-arm/${testRoboticArmId}`)
        .expect(200)
        .expect((res) => {
          expect(res.body.success).toBe(true);
          expect(Array.isArray(res.body.data)).toBe(true);
          expect(res.body.data.length).toBeGreaterThan(0);
        });
    });
  });

  describe('GET /servo-motors/motor/:motorId', () => {
    it('should get a servo motor by motorId', () => {
      return request(app.getHttpServer())
        .get('/servo-motors/motor/SM-TEST-001')
        .expect(200)
        .expect((res) => {
          expect(res.body.success).toBe(true);
          expect(res.body.data.motorId).toBe('SM-TEST-001');
        });
    });

    it('should return 404 for non-existent motorId', () => {
      return request(app.getHttpServer())
        .get('/servo-motors/motor/NON-EXISTENT')
        .expect(404);
    });
  });

  describe('PATCH /servo-motors/:id', () => {
    it('should update a servo motor', () => {
      return request(app.getHttpServer())
        .patch(`/servo-motors/${testServoMotorId}`)
        .send({
          motorName: 'Updated Test Motor',
          maxTorque: 25,
          notes: 'Updated notes',
        })
        .expect(200)
        .expect((res) => {
          expect(res.body.success).toBe(true);
          expect(res.body.data.motorName).toBe('Updated Test Motor');
          expect(res.body.data.maxTorque).toBe(25);
          expect(res.body.data.notes).toBe('Updated notes');
        });
    });

    it('should fail to update with invalid data', () => {
      return request(app.getHttpServer())
        .patch(`/servo-motors/${testServoMotorId}`)
        .send({
          maxTorque: -10, // Invalid - should be positive
        })
        .expect(400);
    });
  });

  describe('DELETE /servo-motors/:id', () => {
    it('should delete a servo motor', async () => {
      // Create a motor to delete
      const createRes = await request(app.getHttpServer())
        .post('/servo-motors')
        .send({
          motorId: 'SM-TEST-DELETE',
          motorName: 'Motor to Delete',
          roboticArmId: testRoboticArmId,
          jointPosition: 'J5',
          model: 'Delete Model',
        });

      const motorToDelete = createRes.body.data.id;

      return request(app.getHttpServer())
        .delete(`/servo-motors/${motorToDelete}`)
        .expect(200)
        .expect((res) => {
          expect(res.body.success).toBe(true);
          expect(res.body.message).toContain('deleted successfully');
        });
    });

    it('should return 404 when deleting non-existent motor', () => {
      return request(app.getHttpServer())
        .delete('/servo-motors/non-existent-id')
        .expect(404);
    });
  });

  describe('Edge Cases', () => {
    it('should handle optional fields with empty strings', () => {
      return request(app.getHttpServer())
        .post('/servo-motors')
        .send({
          motorId: 'SM-TEST-EMPTY',
          motorName: 'Empty Fields Motor',
          roboticArmId: testRoboticArmId,
          jointPosition: 'J6',
          model: 'Test Model',
          manufacturer: '', // Empty string should be converted to undefined
          encoderResolution: '', // Empty string should be ignored
          gearRatio: '',
          serialNumber: '',
          notes: '',
        })
        .expect(201)
        .expect((res) => {
          expect(res.body.success).toBe(true);
          expect(res.body.data.manufacturer).toBeNull();
          expect(res.body.data.encoderResolution).toBeNull();
        });
    });

    it('should handle valid technical specification formats', () => {
      return request(app.getHttpServer())
        .post('/servo-motors')
        .send({
          motorId: 'SM-TEST-SPECS',
          motorName: 'Specs Motor',
          roboticArmId: testRoboticArmId,
          jointPosition: 'J4',
          model: 'Specs Model',
          ratedVoltage: '48V DC',
          ratedCurrent: '5.2A',
          encoderResolution: '8192 ppr',
          gearRatio: '50:1',
        })
        .expect(201)
        .expect((res) => {
          expect(res.body.success).toBe(true);
          expect(res.body.data.ratedVoltage).toBe('48V DC');
          expect(res.body.data.ratedCurrent).toBe('5.2A');
          expect(res.body.data.encoderResolution).toBe('8192 ppr');
          expect(res.body.data.gearRatio).toBe('50:1');
        });
    });
  });
});
