import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateCampaignDto } from './dto/create-campaign.dto';

@Injectable()
export class CampaignService {
    constructor(private prisma: PrismaService) { }

    async create(createCampaignDto: CreateCampaignDto) {
        const authorId = createCampaignDto.authorId;

        return this.prisma.campaign.create({
            data: {
                title: createCampaignDto.title,
                description: createCampaignDto.description,
                targetAmount: createCampaignDto.targetAmount,
                category: createCampaignDto.category,
                authorId: authorId,
                deadline: createCampaignDto.deadline ? new Date(createCampaignDto.deadline) : null,
                imageUrl: createCampaignDto.imageUrl,
                categoryDetail: createCampaignDto.categoryDetail,
                isLive: createCampaignDto.isLive,
                liveEndDate: createCampaignDto.liveEndDate ? new Date(createCampaignDto.liveEndDate) : null,
                liveMediaUrl: createCampaignDto.liveMediaUrl,
            },
        });
    }

    async findAll() {
        const campaigns = await this.prisma.campaign.findMany({
            include: {
                _count: {
                    select: {
                        donations: true,
                        updates: true
                    },
                },
                donations: {
                    select: {
                        amenCount: true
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
                }
            },
            orderBy: {
                createdAt: 'desc',
            },
        });

        return campaigns.map(c => {
            const donations = (c as any).donations || [];
            const totalAmens = donations.reduce((sum: number, d: any) => sum + (d.amenCount || 0), 0);

            // Remove donations from the list response to keep it light
            const { donations: _, ...campaignData } = c as any;
            return {
                ...campaignData,
                totalAmens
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
                }
            },
        });

        if (!campaign) {
            throw new NotFoundException(`Campaign with ID ${id} not found`);
        }

        const totalAmens = (campaign.donations || []).reduce((sum, d) => sum + (d.amenCount || 0), 0);

        const processedCampaign = {
            ...campaign,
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
        return this.prisma.campaign.delete({
            where: { id },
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
}
