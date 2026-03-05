import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateCampaignDto } from './dto/create-campaign.dto';

@Injectable()
export class CampaignService {
    constructor(private prisma: PrismaService) { }

    async create(createCampaignDto: any) {
        console.log("Creating campaign with data:", JSON.stringify(createCampaignDto, null, 2));

        const authorId = createCampaignDto.authorId;
        const isLive = String(createCampaignDto.isLiveRequest) === 'true' || createCampaignDto.isLive === true;

        try {
            const campaignData: any = {
                title: String(createCampaignDto.title || ''),
                description: String(createCampaignDto.description || ''),
                targetAmount: Number(createCampaignDto.targetAmount || 0),
                category: createCampaignDto.category || 'GALANG_DANA',
                authorId: authorId,
                status: createCampaignDto.status || 'PENDING',
                deadline: createCampaignDto.deadline ? new Date(createCampaignDto.deadline) : null,
                imageUrl: createCampaignDto.imageUrl || null,
                categoryDetail: createCampaignDto.categoryDetail || null,
                isLive: isLive,
                liveMediaUrl: createCampaignDto.liveMediaUrl || null,
                location: createCampaignDto.location || null,
                tags: []
            };

            if (isLive) {
                campaignData.liveEndsAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
            } else if (createCampaignDto.liveEndsAt) {
                const date = new Date(createCampaignDto.liveEndsAt);
                campaignData.liveEndsAt = isNaN(date.getTime()) ? null : date;
            }

            if (createCampaignDto.tags) {
                if (typeof createCampaignDto.tags === 'string') {
                    campaignData.tags = createCampaignDto.tags.split(',').map((t: string) => t.trim()).filter(Boolean);
                } else if (Array.isArray(createCampaignDto.tags)) {
                    campaignData.tags = createCampaignDto.tags;
                }
            }

            const campaign = await this.prisma.campaign.create({
                data: campaignData,
            });

            // Automatically create the first update if it's a live report
            if (campaign.isLive && campaign.liveMediaUrl) {
                await this.prisma.campaignUpdate.create({
                    data: {
                        campaignId: campaign.id,
                        title: 'Laporan Langsung Dimulai',
                        content: 'Kampanye ini telah diverifikasi dan tim lapangan telah mengaktifkan laporan langsung.',
                        videoUrl: campaign.liveMediaUrl,
                        activityDate: new Date()
                    }
                });
            }

            return campaign;
        } catch (error) {
            console.error("PRISMA CREATE ERROR:", error);
            throw error;
        }
    }

    async findAll(type?: string) {
        const campaigns = await this.prisma.campaign.findMany({
            where: type ? { category: type as any } : {},
            include: {
                _count: {
                    select: {
                        donations: true,
                        updates: true
                    },
                },
                donations: {
                    where: { paymentStatus: 'SUCCESS' },
                    orderBy: { createdAt: 'desc' },
                    select: {
                        id: true,
                        amenCount: true,
                        userId: true,
                        guestName: true,
                        guestPhone: true,
                        user: {
                            select: {
                                avatarUrl: true
                            }
                        }
                    }
                },
                updates: {
                    take: 1,
                    orderBy: {
                        activityDate: 'desc'
                    },
                    select: {
                        activityDate: true
                    }
                },
                author: {
                    select: {
                        name: true,
                        avatarUrl: true
                    }
                },
                disbursements: {
                    where: { status: { in: ['PENDING', 'APPROVED', 'COMPLETED'] } },
                    select: { amount: true }
                }
            },
            orderBy: {
                createdAt: 'desc',
            },
        });

        const now = new Date();

        return campaigns.map(c => {
            const donations = (c as any).donations || [];
            const totalAmens = donations.reduce((sum: number, d: any) => sum + (d.amenCount || 0), 0);

            // Calculate Unique Donors
            const uniqueDonors = new Set();
            const recentDonorAvatars: string[] = [];

            // Loop through donations (already sorted desc)
            donations.forEach((d: any) => {
                let key = d.id; // Fallback
                if (d.userId) key = `user:${d.userId}`;
                else if (d.guestPhone) key = `phone:${d.guestPhone}`;
                else if (d.guestName && d.guestName !== 'Hamba Allah') key = `name:${d.guestName}`;

                if (!uniqueDonors.has(key)) {
                    uniqueDonors.add(key);

                    // Collect avatar if available and needed (max 3)
                    if (recentDonorAvatars.length < 3) {
                        // Prefer user avatar, else specific placeholder logic could be here, 
                        // but for now we only grab real avatars or rely on frontend to show placeholders if needed.
                        // Actually, let's just push what we have. If user is null, we might want a placeholder.
                        // But easier to send null/string to frontend.
                        if (d.user?.avatarUrl) {
                            recentDonorAvatars.push(d.user.avatarUrl);
                        } else {
                            // Use a placeholder generator if guest
                            recentDonorAvatars.push(`https://ui-avatars.com/api/?name=${d.guestName || 'Donatur'}&background=random`);
                        }
                    }
                }
            });

            // Auto-off logic: Check expiration
            let isLive = c.isLive;
            if (isLive && c.liveEndsAt && new Date(c.liveEndsAt) < now) {
                isLive = false;
            }

            // Calculate availableBalance
            const totalDisbursed = (c.disbursements || []).reduce((sum: number, d: any) => sum + Number(d.amount), 0);
            const availableBalance = Number(c.currentAmount || 0) - totalDisbursed;

            // Remove donations and disbursements from the list response to keep it light
            const { donations: _, disbursements: __, ...campaignData } = c as any;
            return {
                ...campaignData,
                isLive, // Overwrite with calculated status
                totalAmens,
                donorCount: uniqueDonors.size,
                recentDonorAvatars,
                availableBalance: Math.max(0, availableBalance)
            };
        });
    }

    async findOne(id: string) {
        const campaign = await this.prisma.campaign.findUnique({
            where: { id },
            include: {
                _count: {
                    select: { donations: true },
                },
                updates: {
                    orderBy: {
                        activityDate: 'desc'
                    }
                },
                donations: {
                    where: {
                        paymentStatus: 'SUCCESS'
                    },
                    include: {
                        user: {
                            select: {
                                name: true
                            }
                        }
                    },
                    orderBy: {
                        createdAt: 'desc'
                    }
                },
                author: {
                    select: {
                        name: true,
                        avatarUrl: true,
                        role: true,
                        phoneNumber: true
                    }
                }
            },
        });

        if (!campaign) {
            throw new NotFoundException(`Campaign with ID ${id} not found`);
        }

        const now = new Date();
        const totalAmens = (campaign.donations || []).reduce((sum, d) => sum + (d.amenCount || 0), 0);

        // Auto-off logic
        let isLive = campaign.isLive;
        if (isLive && campaign.liveEndsAt && new Date(campaign.liveEndsAt) < now) {
            isLive = false;
        }

        const processedCampaign = {
            ...campaign,
            isLive,
            totalAmens,
            donations: campaign.donations.map(d => ({
                ...d,
                prayer: d.prayerStatus === 'APPROVED' ? d.prayer : null
            }))
        };

        return processedCampaign;
    }

    async update(id: string, data: any) {
        const { targetAmount, deadline, ...rest } = data;
        return this.prisma.campaign.update({
            where: { id },
            data: {
                ...rest,
                targetAmount: targetAmount ? Number(targetAmount) : undefined,
                deadline: deadline ? new Date(deadline) : undefined,
            },
        });
    }

    async remove(id: string) {
        // Cascade delete: handle relations manually in Prisma if not defined in schema
        return this.prisma.$transaction(async (tx) => {
            // 1. Delete Amens related to donations of this campaign
            await tx.amen.deleteMany({
                where: { donation: { campaignId: id } }
            });

            // 2. Delete WalletTransactions linked to this campaign's disbursements? 
            // Better check if we have them. Based on previous edit, we added them to walletTransaction table.
            // But let's stick to the basics first.

            // 3. Delete Donations
            await tx.donation.deleteMany({
                where: { campaignId: id }
            });

            // 4. Delete Updates
            await tx.campaignUpdate.deleteMany({
                where: { campaignId: id }
            });

            // 5. Delete Disbursements
            await tx.disbursement.deleteMany({
                where: { campaignId: id }
            });

            // 6. Delete Campaign
            return tx.campaign.delete({
                where: { id: id }
            });
        });
    }

    async getHeroCampaigns(): Promise<any[]> {
        return this.prisma.campaign.findMany({
            where: {
                isFeatured: true,
                status: 'ACTIVE'
            },
            select: {
                id: true,
                title: true,
                imageUrl: true,
                updates: {
                    take: 1,
                    orderBy: {
                        activityDate: 'desc'
                    },
                    select: {
                        title: true,
                        activityDate: true
                    }
                }
            }
        });
    }

    async getSummaryStats() {
        const activeCampaigns = await this.prisma.campaign.count({
            where: {
                status: { in: ['ACTIVE', 'PENDING'] }
            }
        });

        const totalDonationAmount = await this.prisma.campaign.aggregate({
            _sum: {
                currentAmount: true
            }
        });

        const activeCampaignsStats = await this.prisma.campaign.aggregate({
            where: { status: { in: ['ACTIVE', 'PENDING'] } },
            _sum: {
                targetAmount: true,
                currentAmount: true
            }
        });

        const totalContributions = await this.prisma.donation.count();

        // New: Count donations today
        const startOfDay = new Date();
        startOfDay.setHours(0, 0, 0, 0);
        const donationsToday = await this.prisma.donation.count({
            where: {
                createdAt: {
                    gte: startOfDay
                },
                paymentStatus: 'SUCCESS'
            }
        });

        return {
            activeCampaigns,
            totalDonationAmount: totalDonationAmount._sum.currentAmount || 0,
            totalContributions,
            activeTargetAmount: activeCampaignsStats._sum.targetAmount || 0,
            activeCurrentAmount: activeCampaignsStats._sum.currentAmount || 0,
            donationsToday
        };
    }
    async addUpdate(campaignId: string, data: { title: string, content: string, videoUrl?: string }) {
        const startOfDay = new Date();
        startOfDay.setHours(0, 0, 0, 0);

        const endOfDay = new Date();
        endOfDay.setHours(23, 59, 59, 999);

        const existingUpdate = await this.prisma.campaignUpdate.findFirst({
            where: {
                campaignId: campaignId,
                activityDate: {
                    gte: startOfDay,
                    lte: endOfDay
                }
            }
        });

        if (existingUpdate) {
            throw new Error("Maksimal 1 kabar baru per hari untuk kampanye ini.");
        }

        return this.prisma.campaignUpdate.create({
            data: {
                title: data.title,
                content: data.content,
                videoUrl: data.videoUrl,
                campaignId: campaignId,
                activityDate: new Date()
            }
        });
    }

    // TESTING ONLY: Helper to move last update to yesterday so we can test "1 per day" logic
    async debugResetDailyLimit(campaignId: string) {
        const lastUpdate = await this.prisma.campaignUpdate.findFirst({
            where: { campaignId },
            orderBy: { createdAt: 'desc' }
        });

        if (lastUpdate) {
            const yesterday = new Date();
            yesterday.setDate(yesterday.getDate() - 1);

            await this.prisma.campaignUpdate.update({
                where: { id: lastUpdate.id },
                data: {
                    activityDate: yesterday
                }
            });
            return { message: "Update terakhir berhasil dimundurkan ke kemarin. Silakan tes input baru." };
        }
        return { message: "Belum ada update untuk dimundurkan." };
    }
    async getTransparencyReport(id: string) {
        const campaign = await this.prisma.campaign.findUnique({
            where: { id },
            include: {
                disbursements: {
                    where: { status: 'COMPLETED' }
                }
            }
        });

        if (!campaign) throw new NotFoundException('Campaign not found');

        const settings = await this.prisma.setting.findUnique({ where: { id: 'global' } });
        const feePercentage = (settings as any)?.platformFeePercentage || 5;

        const totalGross = Number(campaign.currentAmount || 0);
        const totalFees = (totalGross * feePercentage) / 100;
        const netAvailable = totalGross - totalFees;
        const totalDisbursed = campaign.disbursements.reduce((sum, d) => sum + Number(d.amount), 0);
        const remaining = Math.max(0, netAvailable - totalDisbursed);

        return {
            campaignId: campaign.id,
            title: campaign.title,
            totalGross,
            feePercentage,
            totalFees,
            netAvailable,
            totalDisbursed,
            remaining,
            updatedAt: campaign.updatedAt,
            usage: campaign.disbursements.map(d => ({
                id: d.id,
                amount: Number(d.amount),
                date: (d as any).updatedAt,
                purpose: (d as any).purpose || 'Penyerahan dana ke penerima manfaat'
            }))
        };
    }
}
