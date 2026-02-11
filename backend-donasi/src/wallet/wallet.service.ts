import { Injectable, BadRequestException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class WalletService {
    constructor(private prisma: PrismaService) { }

    async getBalance(userId: string) {
        const user = await this.prisma.user.findUnique({
            where: { id: userId },
            select: { walletBalance: true },
        });
        return { balance: user?.walletBalance || 0 };
    }

    async topUp(userId: string, amount: number) {
        if (amount <= 0) throw new BadRequestException('Amount must be positive');

        await this.prisma.$transaction([
            this.prisma.user.update({
                where: { id: userId },
                data: { walletBalance: { increment: amount } },
            }),
            this.prisma.walletTransaction.create({
                data: {
                    amount,
                    type: 'TOPUP',
                    userId,
                    description: 'Top Up Saldo Kebaikan',
                },
            }),
        ]);
        return this.getBalance(userId);
    }

    async pay(userId: string, amount: number, campaignId: string, prayer?: string) {
        if (amount <= 0) throw new BadRequestException('Amount must be positive');

        const user = await this.prisma.user.findUnique({ where: { id: userId } });

        // Check sufficient balance
        if (!user || Number(user.walletBalance) < amount) {
            throw new BadRequestException('Saldo Kebaikan tidak mencukupi. Silakan Top Up.');
        }

        try {
            const [, , donation] = await this.prisma.$transaction([
                this.prisma.user.update({
                    where: { id: userId },
                    data: { walletBalance: { decrement: amount } }
                }),
                this.prisma.walletTransaction.create({
                    data: {
                        amount,
                        type: 'SPENDING',
                        userId,
                        description: `Donasi untuk campaign ${campaignId}`
                    }
                }),
                // Create Donation Record
                this.prisma.donation.create({
                    data: {
                        amount,
                        userId,
                        campaignId,
                        paymentStatus: 'SUCCESS',
                        prayer: prayer || null,
                        prayerStatus: prayer ? 'PENDING' : 'APPROVED'
                    }
                }),
                // Update Campaign Current Amount
                this.prisma.campaign.update({
                    where: { id: campaignId },
                    data: { currentAmount: { increment: amount } }
                })
            ]);

            return { success: true, message: 'Donasi Berhasil menggunakan Saldo Kebaikan!', donation };
        } catch (error) {
            console.error('PAY TRANSACTION FAILED:', error);
            throw new BadRequestException('Gagal memproses donasi: ' + error.message);
        }
    }
}
