import { Injectable, OnModuleInit } from '@nestjs/common';
import { PrismaService } from './prisma/prisma.service';
import * as bcrypt from 'bcryptjs';

@Injectable()
export class AppService implements OnModuleInit {
  constructor(private prisma: PrismaService) { }

  async onModuleInit() {
    // Create Default Admin
    const adminEmail = 'admin@donasi.com';
    const existingAdmin = await this.prisma.user.findUnique({ where: { email: adminEmail } });
    if (!existingAdmin) {
      const hashedPassword = await bcrypt.hash('admindonasi123', 10);
      await this.prisma.user.create({
        data: {
          email: adminEmail,
          name: 'Super Admin',
          password: hashedPassword,
          role: 'ADMIN',
        },
      });
      console.log('Admin user created');
    }

    // Create Default Donatur
    const userEmail = 'user@example.com';
    const existingUser = await this.prisma.user.findUnique({ where: { email: userEmail } });
    if (!existingUser) {
      const hashedPassword = await bcrypt.hash('password123', 10);
      await this.prisma.user.create({
        data: {
          email: userEmail,
          name: 'Pengguna Dermawan',
          password: hashedPassword,
          role: 'DONATUR',
        },
      });
      console.log('Default user created');
    }
  }

  getHello(): string {
    return 'Hello World!';
  }
}
