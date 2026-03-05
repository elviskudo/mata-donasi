import { Injectable, Logger } from '@nestjs/common';
import { createCanvas, loadImage } from 'canvas';
import * as path from 'path';
import * as fs from 'fs';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class CertificateService {
    private readonly logger = new Logger(CertificateService.name);

    constructor(private prisma: PrismaService) { }

    private getBaseUploadPath(): string {
        let baseUploadPath = path.join('/mnt', 'uploads');
        if (!fs.existsSync(baseUploadPath)) {
            baseUploadPath = path.resolve(process.cwd(), '..', 'donasi_uploads_storage');
        }
        if (!fs.existsSync(baseUploadPath)) {
            baseUploadPath = path.resolve(process.cwd(), 'uploads');
        }
        return baseUploadPath;
    }

    async generate(userName: string, campaignTitle: string, certificateId: string) {
        try {
            const width = 1200;
            const height = 800;
            const canvas = createCanvas(width, height);
            const ctx = canvas.getContext('2d');

            // Background - Light Creamy
            ctx.fillStyle = '#FFFAF0';
            ctx.fillRect(0, 0, width, height);

            // Elegant Border
            ctx.strokeStyle = '#00BA88';
            ctx.lineWidth = 25;
            ctx.strokeRect(50, 50, width - 100, height - 100);

            ctx.strokeStyle = '#1a1a1a';
            ctx.lineWidth = 2;
            ctx.strokeRect(85, 85, width - 170, height - 170);

            // Text Content
            ctx.fillStyle = '#1a1a1a';
            ctx.textAlign = 'center';

            // Header
            ctx.font = 'bold 65px serif';
            ctx.fillText('PIAGAM PENGHARGAAN', width / 2, 200);

            ctx.font = '30px serif';
            ctx.fillText('MataDonasi memberikan apresiasi setinggi-tingginya kepada:', width / 2, 280);

            // User Name
            ctx.font = 'bold 85px serif';
            ctx.fillStyle = '#00BA88';
            const displayName = userName || 'Hamba Allah';
            ctx.fillText(displayName.toUpperCase(), width / 2, 400);

            // Body Text
            ctx.font = '30px serif';
            ctx.fillStyle = '#1a1a1a';
            ctx.fillText('Atas dedikasi yang sangat luar biasa sebagai', width / 2, 480);

            ctx.font = 'bold 45px serif';
            ctx.fillStyle = '#f59e0b'; // Amber color for "TOP CONTRIBUTOR"
            ctx.fillText('TOP CONTRIBUTOR #1', width / 2, 540);

            ctx.font = '30px serif';
            ctx.fillStyle = '#1a1a1a';
            ctx.fillText('Dalam kampanye kemanusiaan:', width / 2, 600);

            ctx.font = 'italic 32px serif';
            ctx.fillText(`"${campaignTitle}"`, width / 2, 650);

            // Footer
            ctx.font = '18px serif';
            ctx.fillStyle = '#999';
            ctx.fillText(`ID Sertifikat: ${certificateId}`, width / 2, 740);
            ctx.fillText(`Diterbitkan secara otomatis pada: ${new Date().toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' })}`, width / 2, 765);

            // Save to file
            const baseDir = this.getBaseUploadPath();
            const certDir = path.join(baseDir, 'certificates');
            if (!fs.existsSync(certDir)) {
                fs.mkdirSync(certDir, { recursive: true });
            }

            const fileName = `cert_${certificateId}.png`;
            const filePath = path.join(certDir, fileName);
            const buffer = canvas.toBuffer('image/png');
            fs.writeFileSync(filePath, buffer);

            this.logger.log(`Certificate generated: ${filePath}`);

            // Return URL
            return `http://localhost:3001/uploads/certificates/${fileName}`;
        } catch (error) {
            this.logger.error(`Failed to generate certificate: ${error.message}`);
            return null;
        }
    }

    async processTopContributor(campaignId: string, donationId: string) {
        // 1. Determine Top Contributor with Tie-breaker (Earliest donation wins if amounts are equal)
        const topDonors = await this.prisma.donation.groupBy({
            by: ['userId'],
            where: {
                campaignId: campaignId,
                paymentStatus: 'SUCCESS',
                userId: { not: null }
            },
            _sum: { amount: true },
            _min: { createdAt: true }, // For tie-breaker
            orderBy: [
                { _sum: { amount: 'desc' } },
                { _min: { createdAt: 'asc' } }
            ],
            take: 1,
        });

        if (topDonors.length === 0) return null;

        const currentTopDonor = topDonors[0];

        // 2. Fetch current donation context
        const donation = await this.prisma.donation.findUnique({
            where: { id: donationId },
            include: { user: true, campaign: true }
        });

        if (donation && donation.userId === currentTopDonor.userId) {
            // Who was previously #1 for this campaign that WASN'T this user?
            const previousCert = await (this.prisma as any).certificateLog.findFirst({
                where: {
                    campaignId: campaignId,
                    type: 'TOP_CONTRIBUTOR',
                    userId: { not: donation.userId }
                },
                orderBy: { sentAt: 'desc' },
                include: { user: true }
            });

            // --- SECURITY: Privacy check ---
            const userName = donation.isAnonymous ? 'Hamba Allah' : (donation.user?.name || donation.guestName || 'Hamba Allah');
            const campaignTitle = donation.campaign.title;

            // --- OPTIMIZATION: Check if already sent for this USER & CAMPAIGN ---
            const existingCert = await (this.prisma as any).certificateLog.findFirst({
                where: {
                    userId: donation.userId,
                    campaignId: campaignId,
                    type: 'TOP_CONTRIBUTOR'
                }
            });

            if (existingCert) {
                this.logger.log(`Skipping: Top contributor certificate already exists for User ${donation.userId} on Campaign ${campaignId}`);
                return null;
            }

            const certificateUrl = await this.generate(userName, campaignTitle, donationId);

            if (certificateUrl) {
                // Log Data
                await (this.prisma as any).certificateLog.create({
                    data: {
                        userId: donation.userId,
                        donationId: donationId,
                        campaignId: campaignId,
                        certificateUrl: certificateUrl,
                        type: 'TOP_CONTRIBUTOR'
                    }
                });

                return {
                    userName,
                    phoneNumber: (donation.user as any)?.phoneNumber || donation.guestPhone,
                    certificateUrl,
                    oustedDonor: previousCert?.user ? {
                        name: previousCert.user.name,
                        phoneNumber: (previousCert.user as any).phoneNumber
                    } : null
                };
            }
        }

        return null;
    }
}
