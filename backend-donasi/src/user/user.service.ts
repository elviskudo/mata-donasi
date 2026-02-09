
import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class UserService {
    constructor(private prisma: PrismaService) { }

    async findProfile(id: string) {
        // Exclude password
        const user = await this.prisma.user.findUnique({
            where: { id },
            include: {
                _count: {
                    select: {
                        donations: true,
                        campaigns: true,
                    },
                }
            }
        });
        if (user) {
            const { password, ...result } = user;
            return result;
        }
        return null;
    }

    async updateProfile(id: string, data: { name?: string; email?: string }) {
        return this.prisma.user.update({
            where: { id },
            data,
        });
    }

    async getDonationHistory(userId: string) {
        return this.prisma.donation.findMany({
            where: { userId },
            include: {
                campaign: {
                    select: {
                        id: true,
                        title: true,
                        imageUrl: true,
                        status: true
                    }
                }
            },
            orderBy: { createdAt: 'desc' }
        });
    }
}
