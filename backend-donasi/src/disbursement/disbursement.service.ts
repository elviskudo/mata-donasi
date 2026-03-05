import { Injectable, BadRequestException, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { DisbursementStatus, DisbursementMethod } from '@prisma/client';
import { DonationGateway } from '../donation/donation.gateway';
export { DisbursementStatus, DisbursementMethod };

@Injectable()
export class DisbursementService {
    constructor(
        private prisma: PrismaService,
        private donationGateway: DonationGateway
    ) { }

    async getAvailableBalance(campaignId: string) {
        const campaign = await this.prisma.campaign.findUnique({
            where: { id: campaignId },
            include: { author: true }
        });

        if (!campaign) throw new NotFoundException('Campaign not found');

        // Total received from successful donations
        const donations = await this.prisma.donation.aggregate({
            where: {
                campaignId,
                paymentStatus: 'SUCCESS',
            },
            _sum: {
                amount: true,
            },
        });

        const totalReceived = donations._sum.amount || 0;

        // Total already disbursed (APPROVED or COMPLETED)
        const disbursements = await this.prisma.disbursement.aggregate({
            where: {
                campaignId,
                status: { in: ['PENDING', 'APPROVED', 'COMPLETED'] },
            },
            _sum: {
                amount: true,
            },
        });

        const totalDisbursed = disbursements._sum.amount || 0;

        return {
            totalReceived: Number(totalReceived),
            totalDisbursed: Number(totalDisbursed),
            availableBalance: Number(totalReceived) - Number(totalDisbursed),
            author: {
                name: campaign.author.name,
                bankName: campaign.author.bankName,
                bankAccount: campaign.author.bankAccount,
                bankHost: campaign.author.bankHost
            }
        };
    }

    async createRequest(userId: string, userRole: string, data: {
        campaignId: string,
        amount: number,
        purpose: string,
        method?: DisbursementMethod,
        bankName?: string,
        bankAccountNumber?: string,
        bankAccountName?: string
    }) {
        return this.prisma.$transaction(async (tx) => {
            // 1. Get campaign and author with lock (if possible, or at least in tx)
            const campaign = await tx.campaign.findUnique({
                where: { id: data.campaignId },
                include: { author: true }
            });

            if (!campaign) throw new NotFoundException('Campaign not found');

            const isOwner = campaign.authorId === userId;
            const isAdmin = userRole === 'ADMIN' || userRole === 'OWNER';

            if (!isOwner && !isAdmin) throw new BadRequestException('Bukan pemilik campaign ini');

            // 2. Atomic Balance Check
            const donations = await tx.donation.aggregate({
                where: { campaignId: data.campaignId, paymentStatus: 'SUCCESS' },
                _sum: { amount: true },
            });

            const disbursements = await tx.disbursement.aggregate({
                where: {
                    campaignId: data.campaignId,
                    status: { in: ['PENDING', 'APPROVED', 'COMPLETED'] },
                },
                _sum: { amount: true },
            });

            const totalReceived = donations._sum.amount || 0;
            const totalDisbursed = disbursements._sum.amount || 0;
            const availableBalance = Number(totalReceived) - Number(totalDisbursed);

            if (data.amount > availableBalance) {
                throw new BadRequestException(`Saldo tidak mencukupi. Maksimal penarikan: Rp ${availableBalance.toLocaleString('id-ID')}`);
            }

            // 3. Bank Details Priority: Manual Input > Author Profile > Default/Error
            let bName = data.bankName || campaign.author.bankName;
            let bAccount = data.bankAccountNumber || campaign.author.bankAccount;
            let bAccountName = data.bankAccountName || campaign.author.bankHost;

            if (data.method === 'WALLET') {
                bName = 'SALDO KEBAIKAN';
                bAccount = '-';
                bAccountName = campaign.author.name;
            }

            if (!bName || !bAccount) {
                throw new BadRequestException('Rekening bank belum dikonfigurasi. Silakan lengkapi profil atau isi secara manual.');
            }

            const created = await tx.disbursement.create({
                data: {
                    campaignId: data.campaignId,
                    amount: data.amount,
                    method: data.method || 'BANK_TRANSFER',
                    bankName: bName,
                    bankAccountNumber: bAccount,
                    bankAccountName: bAccountName || 'Pemilik Kampanye',
                    purpose: data.purpose,
                    status: 'PENDING'
                } as any
            });

            this.donationGateway.notifyDisbursementUpdate(data.campaignId);
            return created;
        });
    }

    async findAllRequests() {
        return this.prisma.disbursement.findMany({
            include: {
                campaign: {
                    select: {
                        title: true,
                        author: {
                            select: { name: true, email: true }
                        }
                    }
                }
            },
            orderBy: { createdAt: 'desc' }
        });
    }

    async updateStatus(disbursementId: string, status: DisbursementStatus, adminNotes?: string, receiptUrl?: string) {
        const disbursement = await this.prisma.disbursement.findUnique({ where: { id: disbursementId } });
        if (!disbursement) throw new NotFoundException('Disbursement not found');

        const updated = await this.prisma.disbursement.update({
            where: { id: disbursementId },
            include: { campaign: true },
            data: {
                status,
                adminNotes,
                receiptUrl,
                updatedAt: new Date()
            }
        });

        // If completed, check if campaign should be marked as WITHDRAWN
        if (status === 'COMPLETED') {
            const { availableBalance } = await this.getAvailableBalance(updated.campaignId);

            // Only mark as WITHDRAWN if no more funds left
            if (availableBalance <= 0) {
                await this.prisma.campaign.update({
                    where: { id: updated.campaignId },
                    data: { status: 'WITHDRAWN' as any }
                });
            }

            // If method is WALLET, add balance to campaign author
            if (updated.method === 'WALLET') {
                await this.prisma.user.update({
                    where: { id: updated.campaign.authorId },
                    data: {
                        walletBalance: {
                            increment: updated.amount
                        }
                    }
                });

                // Optional: Create wallet transaction log
                await this.prisma['walletTransaction']?.create({
                    data: {
                        userId: updated.campaign.authorId,
                        amount: updated.amount,
                        type: 'TOPUP',
                        status: 'SUCCESS',
                        description: `Pencairan dana dari kampanye: ${updated.campaign.title}`
                    }
                }).catch(() => { }); // Ignore if model not exists yet
            }
        }

        this.donationGateway.notifyDisbursementUpdate(updated.campaignId);
        return updated;
    }

    async getCampaignHistory(campaignId: string) {
        return this.prisma.disbursement.findMany({
            where: { campaignId },
            orderBy: { createdAt: 'desc' }
        })
    }
}
