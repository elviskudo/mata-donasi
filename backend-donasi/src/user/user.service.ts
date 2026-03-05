import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { MailService } from '../mail/mail.service';
import * as bcrypt from 'bcryptjs';

@Injectable()
export class UserService {
    constructor(
        private prisma: PrismaService,
        private mailService: MailService
    ) { }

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

    async updateProfile(id: string, data: { name?: string; email?: string; avatarUrl?: string; phoneNumber?: string }) {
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

    async findAllAdmins() {
        return this.prisma.user.findMany({
            where: {
                role: {
                    in: ['ADMIN', 'OWNER', 'MANAJEMEN' as any]
                }
            },
            select: {
                id: true,
                name: true,
                email: true,
                role: true,
                avatarUrl: true,
                createdAt: true
            }
        });
    }

    async findUserByEmail(email: string) {
        return this.prisma.user.findUnique({
            where: { email },
            select: {
                id: true,
                name: true,
                email: true,
                role: true,
                avatarUrl: true
            }
        });
    }

    async updateRole(userId: string, role: 'ADMIN' | 'DONATUR' | 'OWNER' | 'MANAJEMEN') {
        return this.prisma.user.update({
            where: { id: userId },
            data: { role: role as any }
        });
    }

    async resetPassword(userId: string, newPasswordPlain: string) {
        const hashedPassword = await bcrypt.hash(newPasswordPlain, 10);
        return this.prisma.user.update({
            where: { id: userId },
            data: { password: hashedPassword }
        });
    }

    async inviteAdmin(userId: string, email: string, temporaryPassword: string) {
        await this.mailService.sendAdminInvitationEmail(email, temporaryPassword);
        return { message: 'Admin invited successfully' };
    }
    async turnOnTwoFactorAuthentication(userId: string) {
        return this.prisma.user.update({
            where: { id: userId },
            data: { isTwoFactorAuthenticationEnabled: true }
        });
    }

    async turnOffTwoFactorAuthentication(userId: string) {
        return this.prisma.user.update({
            where: { id: userId },
            data: {
                isTwoFactorAuthenticationEnabled: false,
                twoFactorAuthenticationSecret: null
            }
        });
    }

    async changePassword(userId: string, newPasswordPlain: string) {
        const hashedPassword = await bcrypt.hash(newPasswordPlain, 10);
        return this.prisma.user.update({
            where: { id: userId },
            data: { password: hashedPassword }
        });
    }
}
