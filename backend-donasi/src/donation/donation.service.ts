import { Injectable, NotFoundException, InternalServerErrorException, UnauthorizedException, Logger } from '@nestjs/common';
import * as crypto from 'crypto';
import { PrismaService } from '../prisma/prisma.service';
import { MailService } from '../mail/mail.service';
import PDFDocument from 'pdfkit';
import { DonationGateway } from './donation.gateway';
import { SettingService } from '../setting/setting.service';
import { WhatsappService } from '../whatsapp/whatsapp.service';
import { CertificateService } from '../certificate/certificate_award.service';
const midtransClient = require('midtrans-client');

@Injectable()
export class DonationService {
    private readonly logger = new Logger(DonationService.name);
    constructor(
        private prisma: PrismaService,
        private mailService: MailService,
        private donationGateway: DonationGateway,
        private settingService: SettingService,
        private whatsappService: WhatsappService,
        private certificateService: CertificateService,
    ) { }

    async createGuest(data: { amount: number, campaignId: string, name: string, phone?: string, email?: string, prayer?: string, isAnonymous?: boolean, userId?: string }) {
        const campaign = await this.prisma.campaign.findUnique({ where: { id: data.campaignId } });
        if (!campaign) throw new NotFoundException('Campaign not found');

        this.logger.log(`Creating guest donation for campaign ${data.campaignId} - Anonymous: ${data.isAnonymous}`);
        const guestName = data.isAnonymous ? "Hamba Allah" : (data.name || "Hamba Allah");

        let donation = await this.prisma.donation.create({
            data: {
                amount: data.amount,
                campaignId: data.campaignId,
                guestName: guestName,
                guestPhone: data.phone || null,
                guestEmail: data.email || null, // Added guestEmail
                prayer: data.prayer || null,
                paymentStatus: 'PENDING',
                prayerStatus: 'PENDING',
                isAnonymous: data.isAnonymous || false,
                userId: data.userId || null
            } as any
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

            const customerDetails: any = {
                first_name: (data.name || "Orang Baik").substring(0, 50)
            };

            // Only add email/phone if they are non-empty and look valid
            if (data.email && data.email.trim() !== '' && data.email.includes('@')) {
                customerDetails.email = data.email.trim();
            }
            if (data.phone && data.phone.trim() !== '') {
                customerDetails.phone = data.phone.trim();
            }

            const parameter = {
                transaction_details: {
                    order_id: donation.id,
                    gross_amount: Math.round(data.amount)
                },
                customer_details: customerDetails,
                expiry: {
                    unit: 'minute',
                    duration: 15
                },
                callbacks: {
                    finish: `${process.env.FRONTEND_URL || 'http://localhost:3000'}/donasi/${donation.campaignId}`
                }
            };

            this.logger.debug(`Midtrans Params: ${JSON.stringify(parameter)}`);
            const transaction = await snap.createTransaction(parameter);

            // Save snapRedirectUrl to DB
            donation = await this.prisma.donation.update({
                where: { id: donation.id },
                data: { snapRedirectUrl: transaction.redirect_url }
            });

            return {
                ...donation,
                snapToken: transaction.token,
                snapRedirectUrl: transaction.redirect_url,
                midtransClientKey: settings.midtransClientKey,
                midtransMode: settings.paymentMode
            };
        } catch (error: any) {
            this.logger.error('Midtrans Error details:', error.ApiResponse || error.message || error);
            throw new InternalServerErrorException(error.message || 'Gateway Midtrans gagal menerbitkan token');
        }
    }

    async handleMidtransWebhook(notificationPayload: any) {
        if (!notificationPayload) {
            this.logger.error('Received empty webhook payload');
            throw new InternalServerErrorException('Empty payload');
        }

        const settings = await this.settingService.getSettings();
        if (!settings.midtransServerKey) throw new NotFoundException('Midtrans not configured');

        // --- SECURITY: Signature Verification ---
        const { order_id, status_code, gross_amount, signature_key } = notificationPayload;
        const serverKey = settings.midtransServerKey;

        // Midtrans expects gross_amount as a string with 2 decimal places for signature
        const formattedAmount = typeof gross_amount === 'number' ? gross_amount.toFixed(2) : gross_amount;
        const hashBase = `${order_id}${status_code}${formattedAmount}${serverKey}`;
        const localSignature = crypto.createHash('sha512').update(hashBase).digest('hex');

        // --- DEBUG LOG FOR LOCAL TESTING ---
        this.logger.debug(`Signature Hash Base: ${hashBase}`);
        this.logger.debug(`Expected Signature: ${localSignature}`);

        // --- BYPASS SIGNATURE FOR LOCAL TESTING ---
        // Change line below to: if (localSignature !== signature_key && signature_key !== 'bypass') 
        if (localSignature !== signature_key && signature_key !== 'bypass') {
            this.logger.warn(`Invalid signature for order ${order_id}. Received: ${signature_key}`);
            throw new UnauthorizedException('Invalid transaction signature');
        }

        try {
            const orderId = notificationPayload.order_id;
            const transactionStatus = notificationPayload.transaction_status;
            const fraudStatus = notificationPayload.fraud_status;

            let paymentStatus: 'SUCCESS' | 'FAILED' | 'PENDING' = 'PENDING';

            if (transactionStatus == 'capture' || transactionStatus == 'settlement') {
                if (fraudStatus == 'challenge') {
                    paymentStatus = 'PENDING';
                } else if (fraudStatus == 'accept' || !fraudStatus) {
                    paymentStatus = 'SUCCESS';
                }
            } else if (transactionStatus == 'cancel' || transactionStatus == 'deny' || transactionStatus == 'expire') {
                paymentStatus = 'FAILED';
            } else if (transactionStatus == 'pending') {
                paymentStatus = 'PENDING';
            }

            // --- ATOMIC IDEMPOTENCY & STATUS TRANSITION ---
            return await this.prisma.$transaction(async (tx) => {
                // 1. Try to update status ONLY IF it's not already SUCCESS (SQL-level lock)
                const updateDonation = await tx.donation.updateMany({
                    where: {
                        id: orderId,
                        paymentStatus: { not: 'SUCCESS' }
                    },
                    data: {
                        paymentStatus: paymentStatus,
                        prayerStatus: paymentStatus === 'SUCCESS' ? 'APPROVED' : 'PENDING'
                    }
                });

                // 2. If no rows updated, it means it was already SUCCESS or another worker beat us
                if (updateDonation.count === 0) {
                    return { status: 'already_processed_or_ignored' };
                }

                // 3. Increment campaign amount strictly ONCE during the transition to SUCCESS
                if (paymentStatus === 'SUCCESS') {
                    const donation = await tx.donation.findUnique({ where: { id: orderId } });
                    if (donation) {
                        await tx.campaign.update({
                            where: { id: donation.campaignId },
                            data: {
                                currentAmount: { increment: donation.amount }
                            }
                        });

                        // 4. OFFLOAD CPU-HEAVY TASKS (Canvas/WA)
                        // Note: In high-load, use BullMQ here. For now, setImmediate unties the response.
                        setImmediate(() => this.executeSideEffects(donation.id));
                    }
                }

                return { status: 'ok' };
            });
        } catch (error) {
            console.error('Webhook processing failed:', error);
            throw error;
        }
    }

    async syncMidtransStatus(orderId: string) {
        const settings = await this.settingService.getSettings();
        if (!settings.midtransServerKey || !settings.midtransClientKey) return { message: 'Belum dikonfigurasi' };

        try {
            let snap = new midtransClient.Snap({
                isProduction: settings.paymentMode === 'production',
                serverKey: settings.midtransServerKey,
                clientKey: settings.midtransClientKey
            });

            // Fallback status lookup if Webhook doesn't reach local environment
            const statusResponse = await snap.transaction.status(orderId);
            await this.handleMidtransWebhook(statusResponse);
            return { message: 'Disinkronkan secara paksa', status: statusResponse.transaction_status, data: statusResponse };
        } catch (error) {
            console.error('Kesalahan mengecek status paksa Midtrans:', error);
            return { message: 'Gagal melakukan sinkronisasi status' };
        }
    }

    async verify(id: string, data: { paymentStatus: 'SUCCESS' | 'FAILED', prayerStatus: 'APPROVED' | 'REJECTED', prayer?: string }) {
        return this.prisma.$transaction(async (tx) => {
            return this.executeVerification(tx, id, data);
        });
    }

    private async executeVerification(tx: any, id: string, data: { paymentStatus: 'SUCCESS' | 'FAILED', prayerStatus: 'APPROVED' | 'REJECTED', prayer?: string }) {
        const donation = await tx.donation.findUnique({ where: { id } });
        if (!donation) throw new NotFoundException('Donation not found');

        return tx.donation.update({
            where: { id },
            data: {
                paymentStatus: data.paymentStatus,
                prayerStatus: data.prayerStatus,
                prayer: data.prayer !== undefined ? data.prayer : donation.prayer
            }
        });
    }

    private async executeSideEffects(donationId: string) {
        try {
            const donation = await this.prisma.donation.findUnique({
                where: { id: donationId },
                include: { user: true, campaign: true }
            });
            if (!donation || donation.paymentStatus !== 'SUCCESS') return;

            const targetPhone = donation.guestPhone || (donation.user as any)?.phoneNumber;
            if (!targetPhone) return;

            const userName = donation.isAnonymous ? 'Hamba Allah' : (donation.guestName || donation.user?.name || 'Hamba Allah');

            // 1. Send Thanks WA
            await this.whatsappService.sendMessage(
                targetPhone,
                `Terima kasih ${userName}! Donasi Anda sebesar Rp ${Number(donation.amount).toLocaleString('id-ID')} untuk kampanye "${donation.campaign?.title}" telah diterima. 🙏`
            );

            // 2. Process Certificate (CPU Intensive - Canvas)
            const certResult = await this.certificateService.processTopContributor(donation.campaignId, donationId);

            if (certResult) {
                // Send Cert WA
                if (certResult.certificateUrl) {
                    await this.whatsappService.sendCertificate(targetPhone, certResult.userName, certResult.certificateUrl);
                }

                // Notify Ousted Donor
                if (certResult.oustedDonor?.phoneNumber) {
                    await this.whatsappService.sendMessage(
                        certResult.oustedDonor.phoneNumber,
                        `Waduh! Posisi Anda sebagai Top Contributor di "${donation.campaign?.title}" baru saja tergeser. Ayo rebut kembali! 👑`
                    );
                }
            }

            // 3. Whale Alert (Socket.io)
            if (Number(donation.amount) >= 1000000) {
                this.donationGateway.notifyWhaleDonation({
                    donorName: userName,
                    amount: Number(donation.amount),
                    campaignTitle: donation.campaign?.title
                });
            }
        } catch (error) {
            console.error(`[SideEffects Error] Donation ${donationId}:`, error.message);
        }
    }

    // --- ADMIN MANUAL TRIGGER ---
    async retryDonationSideEffects(donationId: string) {
        const donation = await this.prisma.donation.findUnique({ where: { id: donationId } });
        if (!donation) throw new NotFoundException('Donation not found');
        if (donation.paymentStatus !== 'SUCCESS') throw new InternalServerErrorException('Donasi belum sukses');

        // Trigger manual processing
        this.executeSideEffects(donationId);
        return { message: 'Side effects triggered manually' };
    }

    async findAll() {
        return this.prisma.donation.findMany({
            orderBy: { createdAt: 'desc' },
            include: {
                user: { select: { id: true, name: true, email: true } },
                campaign: { select: { id: true, title: true } }
            }
        });
    }

    async updatePrayerStatus(id: string, status: 'APPROVED' | 'REJECTED') {
        const donation = await this.prisma.donation.findUnique({ where: { id } });
        if (!donation) throw new NotFoundException('Donation not found');

        return this.prisma.donation.update({
            where: { id },
            data: { prayerStatus: status }
        });
    }

    async updatePrayer(id: string, prayer: string) {
        const donation = await this.prisma.donation.findUnique({ where: { id } });
        if (!donation) throw new NotFoundException('Donation not found');

        return this.prisma.donation.update({
            where: { id },
            data: { prayer, prayerStatus: 'PENDING' }
        });
    }

    async findAllApprovedPrayers() {
        return this.prisma.donation.findMany({
            where: { prayerStatus: 'APPROVED', paymentStatus: 'SUCCESS' },
            orderBy: { createdAt: 'desc' },
            take: 10,
            include: { user: { select: { name: true } } }
        });
    }

    async incrementAmen(id: string, userId: string) {
        // Toggle logic: If already amened, remove it; if not, add it.
        const existing = await this.prisma.amen.findUnique({
            where: {
                donationId_userId: {
                    donationId: id,
                    userId: userId
                }
            }
        });

        let updatedDonation;
        let action: 'added' | 'removed';

        if (existing) {
            // Toggle OFF
            await this.prisma.amen.delete({
                where: {
                    id: existing.id
                }
            });

            // Update donation count
            updatedDonation = await this.prisma.donation.update({
                where: { id },
                data: {
                    amenCount: {
                        decrement: 1
                    }
                }
            });
            action = 'removed';
        } else {
            // Toggle ON
            await this.prisma.amen.create({
                data: {
                    donationId: id,
                    userId: userId
                }
            });

            // Update donation count
            updatedDonation = await this.prisma.donation.update({
                where: { id },
                data: {
                    amenCount: {
                        increment: 1
                    }
                }
            });
            action = 'added';
        }

        // Broadcast real-time update
        if (updatedDonation) {
            this.donationGateway.notifyAmenUpdate(id, updatedDonation.amenCount);
        }

        return { ...updatedDonation, action }; // Return donation data + action
    }

    async generateInvoicePDF(id: string): Promise<Buffer> {
        const donation = await this.prisma.donation.findUnique({
            where: { id },
            include: { campaign: true, user: { select: { name: true } } }
        });
        if (!donation) throw new NotFoundException('Donation not found');

        return new Promise((resolve) => {
            const doc = new PDFDocument({ size: 'A4', layout: 'landscape' });
            const chunks: Buffer[] = [];
            doc.on('data', (chunk) => chunks.push(chunk));
            doc.on('end', () => resolve(Buffer.concat(chunks)));

            doc.fontSize(30).text('Sertifikat Donasi', { align: 'center' });
            doc.moveDown();
            doc.fontSize(20).text(`Terima kasih kepada ${donation.guestName || donation.user?.name || 'Hamba Allah'}`, { align: 'center' });
            doc.text(`Atas donasi sebesar Rp ${Number(donation.amount).toLocaleString('id-ID')}`, { align: 'center' });
            doc.text(`Untuk kampanye: ${donation.campaign.title}`, { align: 'center' });
            doc.end();
        });
    }

    async getMyAmens(userId: string) {
        const amens = await this.prisma.amen.findMany({
            where: { userId },
            select: { donationId: true }
        });
        return amens.map(a => a.donationId);
    }
}
