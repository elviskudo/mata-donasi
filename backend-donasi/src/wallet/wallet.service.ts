import { Injectable, BadRequestException, InternalServerErrorException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { MailService } from '../mail/mail.service';
import { SettingService } from '../setting/setting.service';
const midtransClient = require('midtrans-client');

@Injectable()
export class WalletService {
    constructor(
        private prisma: PrismaService,
        private mailService: MailService,
        private settingService: SettingService
    ) { }

    async getBalance(userId: string) {
        const user = await this.prisma.user.findUnique({
            where: { id: userId },
            select: {
                walletBalance: true,
                frozenBalance: true,
                bankName: true,
                bankAccount: true,
                bankHost: true
            },
        });
        return {
            balance: user?.walletBalance || 0,
            frozenBalance: user?.frozenBalance || 0,
            bankName: user?.bankName || '',
            bankAccountNumber: user?.bankAccount || '',
            bankAccountName: user?.bankHost || ''
        };
    }

    async getSavedBanks(userId: string) {
        return this.prisma['savedBank'].findMany({
            where: { userId },
            orderBy: { createdAt: 'desc' }
        });
    }

    async deleteSavedBank(userId: string, id: string) {
        return this.prisma['savedBank'].deleteMany({
            where: { id, userId }
        });
    }

    async topUp(userId: string, amount: number) {
        if (amount <= 0) throw new BadRequestException('Amount must be positive');

        const user = await this.prisma.user.findUnique({ where: { id: userId } });
        if (!user) throw new BadRequestException('User not found');

        const transactionData = await this.prisma.walletTransaction.create({
            data: {
                amount,
                type: 'TOPUP',
                status: 'PENDING',
                userId,
                description: 'Top Up Saldo Kebaikan',
            },
        });

        const settings = await this.settingService.getSettings();
        if (!settings.midtransServerKey || !settings.midtransClientKey) {
            throw new InternalServerErrorException('Gateway Pembayaran Belum Dikonfigurasi');
        }

        try {
            let snap = new midtransClient.Snap({
                isProduction: settings.paymentMode === 'production',
                serverKey: settings.midtransServerKey,
                clientKey: settings.midtransClientKey
            });

            let parameter = {
                transaction_details: {
                    order_id: transactionData.id,
                    gross_amount: amount
                },
                customer_details: {
                    first_name: user.name,
                    email: user.email
                },
                expiry: {
                    unit: 'minutes',
                    duration: 15
                },
                callbacks: {
                    finish: process.env.FRONTEND_URL || 'http://localhost:3000'
                }
            };

            const transaction = await snap.createTransaction(parameter);
            return { ...transactionData, snapToken: transaction.token, snapRedirectUrl: transaction.redirect_url };
        } catch (error) {
            console.error('Midtrans TopUp Error:', error);
            throw new InternalServerErrorException('Gateway Midtrans gagal menerbitkan token Top Up');
        }
    }

    async mockTopUp(userId: string, amount: number) {
        if (amount <= 0) throw new BadRequestException('Amount must be positive');

        const user = await this.prisma.user.findUnique({ where: { id: userId } });
        if (!user) throw new BadRequestException('User not found');

        const transactionData = await this.prisma.walletTransaction.create({
            data: {
                amount,
                type: 'TOPUP',
                status: 'SUCCESS', // Automatically succeed
                userId,
                description: 'Top Up Simulasi',
            },
        });

        // Increment the user's balance directly
        await this.prisma.user.update({
            where: { id: userId },
            data: { walletBalance: { increment: amount } }
        });

        return { message: 'Top up simulasi berhasil', balance: Number(user.walletBalance) + amount };
    }

    async pay(userId: string, amount: number, campaignId: string, prayer?: string, isAnonymous: boolean = false) {
        if (amount <= 0) throw new BadRequestException('Amount must be positive');

        const user = await this.prisma.user.findUnique({ where: { id: userId } });
        if (!user) throw new BadRequestException('User not found');

        // Check sufficient balance (Total - Frozen)
        const availableAmount = Number(user.walletBalance) - Number((user as any).frozenBalance || 0);
        if (availableAmount < amount) {
            throw new BadRequestException('Saldo Kebaikan tidak mencukupi (Sebagian saldo sedang dalam antrean penarikan).');
        }

        const campaignRecord = await this.prisma.campaign.findUnique({ where: { id: campaignId } });
        if (!campaignRecord) throw new BadRequestException('Campaign not found');

        try {
            const [, , donation, campaign] = await this.prisma.$transaction([
                this.prisma.user.update({
                    where: { id: userId },
                    data: { walletBalance: { decrement: amount } }
                }),
                this.prisma.walletTransaction.create({
                    data: {
                        amount,
                        type: 'SPENDING',
                        userId,
                        description: `Donasi untuk campaign ${campaignRecord.title}`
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
                        prayerStatus: prayer ? 'PENDING' : 'APPROVED',
                        isAnonymous
                    }
                }),
                // Update Campaign Current Amount
                this.prisma.campaign.update({
                    where: { id: campaignId },
                    data: { currentAmount: { increment: amount } }
                })
            ]);

            // Send Invoice Email (Non-blocking)
            this.mailService.sendDonationInvoice(donation, campaign, { email: user.email, name: user.name }).catch(err =>
                console.error('Failed to send wallet donation invoice email:', err)
            );

            return { success: true, message: 'Donasi Berhasil menggunakan Saldo Kebaikan!', donation };
        } catch (error) {
            console.error('PAY TRANSACTION FAILED:', error);
            throw new BadRequestException('Gagal memproses donasi: ' + error.message);
        }
    }

    async getTransactions(userId: string) {
        return this.prisma.walletTransaction.findMany({
            where: { userId },
            orderBy: { createdAt: 'desc' },
        });
    }

    // --- WITHDRAWAL FEATURES (REVAMPED) ---

    async requestWithdrawal(userId: string, data: {
        amount: number;
        bankName: string;
        bankAccountNumber: string;
        bankAccountName: string;
    }) {
        if (data.amount <= 0) throw new BadRequestException('Amount must be positive');

        return this.prisma.$transaction(async (tx) => {
            const user = await tx.user.findUnique({ where: { id: userId } });
            if (!user) throw new BadRequestException('User not found');

            // 1. Check Available Balance (Actual - Frozen)
            const availableAmount = Number(user.walletBalance) - Number((user as any).frozenBalance || 0);
            if (availableAmount < data.amount) {
                throw new BadRequestException('Saldo tidak mencukupi (Sebagian saldo sedang dalam proses penarikan).');
            }

            // 2. Freeze the Balance & Save Bank Info for next time
            await tx.user.update({
                where: { id: userId },
                data: {
                    frozenBalance: { increment: data.amount },
                    bankName: data.bankName,
                    bankAccount: data.bankAccountNumber,
                    bankHost: data.bankAccountName
                } as any
            });

            // 2.5 Auto-Save to SavedBank if same account doesn't exist
            const existingSaved = await tx['savedBank'].findFirst({
                where: {
                    userId,
                    bankAccountNumber: data.bankAccountNumber,
                    bankName: data.bankName
                }
            });

            if (!existingSaved) {
                await tx['savedBank'].create({
                    data: {
                        userId,
                        bankName: data.bankName,
                        bankAccountNumber: data.bankAccountNumber,
                        bankAccountName: data.bankAccountName
                    }
                });
            }

            // 3. Create Request (PENDING)
            return tx['withdrawalRequest'].create({
                data: {
                    userId,
                    amount: data.amount,
                    bankName: data.bankName,
                    bankAccountNumber: data.bankAccountNumber,
                    bankAccountName: data.bankAccountName,
                    status: 'PENDING'
                }
            });
        });
    }

    async getAllWithdrawals() {
        return this.prisma['withdrawalRequest'].findMany({
            include: { user: { select: { name: true, email: true } } },
            orderBy: { createdAt: 'desc' }
        });
    }

    // Role: Finance/Admin - APPROVE & ISSUE INVOICE
    async approveWithdrawal(id: string, adminNotes?: string) {
        const withdrawal = await this.prisma['withdrawalRequest'].findUnique({ where: { id } });
        if (!withdrawal) throw new BadRequestException('Request not found');
        if (withdrawal.status !== 'PENDING') throw new BadRequestException('Bukan status PENDING');

        const invoiceNo = `INV/BANK/${new Date().getFullYear()}/${Math.random().toString(36).substring(2, 8).toUpperCase()}`;

        return this.prisma['withdrawalRequest'].update({
            where: { id },
            data: {
                status: 'APPROVED',
                invoiceNo,
                adminNotes: adminNotes || 'Disetujui Keuangan. Menunggu proses transfer bank.'
            } as any
        });
    }

    // Role: Bank Admin / External - COMPLETE & DEDUCT DB
    async completeWithdrawal(id: string, bankReference?: string) {
        const withdrawal = await this.prisma['withdrawalRequest'].findUnique({
            where: { id },
            include: { user: true }
        });

        if (!withdrawal) throw new BadRequestException('Request not found');
        if (withdrawal.status !== 'APPROVED') throw new BadRequestException('Hanya request APPROVED yang bisa diselesaikan bank');

        return this.prisma.$transaction(async (tx) => {
            // 1. Deduct actual walletBalance AND frozenBalance
            await tx.user.update({
                where: { id: withdrawal.userId },
                data: {
                    walletBalance: { decrement: withdrawal.amount },
                    frozenBalance: { decrement: withdrawal.amount }
                } as any
            });

            // 2. Create Transaction Log
            await tx.walletTransaction.create({
                data: {
                    userId: withdrawal.userId,
                    amount: withdrawal.amount,
                    type: 'SPENDING',
                    status: 'SUCCESS',
                    description: `[COMPLETED] Trf Bank ${withdrawal.bankName} - Ref: ${bankReference || '-'}`
                }
            });

            // 3. Simulate Payout
            await this.simulateMidtransPayout(withdrawal);

            // 4. Update Status
            return tx['withdrawalRequest'].update({
                where: { id },
                data: {
                    status: 'COMPLETED',
                    adminNotes: `Transfer Berhasil. Ref: ${bankReference || '-'}`
                }
            });
        });
    }

    // For "Antrean Bank" (Temen Bank Lu)
    async getBankQueue() {
        return this.prisma['withdrawalRequest'].findMany({
            where: { status: 'APPROVED' },
            include: { user: { select: { name: true, email: true } } },
            orderBy: { updatedAt: 'asc' }
        });
    }

    async rejectWithdrawal(id: string, adminNotes: string) {
        const withdrawal = await this.prisma['withdrawalRequest'].findUnique({ where: { id } });
        if (!withdrawal) throw new BadRequestException('Request not found');
        if (withdrawal.status === 'COMPLETED') throw new BadRequestException('Sudah selesai, tidak bisa ditolak');

        return this.prisma.$transaction(async (tx) => {
            // Un-freeze balance if it was frozen
            if (withdrawal.status === 'PENDING' || withdrawal.status === 'APPROVED') {
                await tx.user.update({
                    where: { id: withdrawal.userId },
                    data: { frozenBalance: { decrement: withdrawal.amount } } as any
                });
            }

            return tx['withdrawalRequest'].update({
                where: { id },
                data: { status: 'REJECTED', adminNotes }
            });
        });
    }

    private async simulateMidtransPayout(withdrawal: any) {
        console.log('--- BANK TRANSFER COMPLETED ---');
        console.log(`Invoice: ${withdrawal.invoiceNo}`);
        console.log(`Amount: Rp ${Number(withdrawal.amount).toLocaleString('id-ID')}`);
        console.log(`To: ${withdrawal.bankName} - ${withdrawal.bankAccountNumber}`);
        console.log('-------------------------------');
    }
}
