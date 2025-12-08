import { Injectable } from '@nestjs/common';
import { PrismaService } from './prisma/prisma.service';

@Injectable()
export class AppService {
  constructor(private prisma: PrismaService) {}

  getHello(): string {
    return 'Hello World!';
  }

  // Example: Get all users
  async getUsers() {
    return this.prisma.user.findMany();
  }

  // Example: Create a new user
  async createUser(email: string, name?: string) {
    return this.prisma.user.create({
      data: { email, name },
    });
  }
}
