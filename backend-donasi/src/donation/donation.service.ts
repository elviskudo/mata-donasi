import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class DonationService {
    constructor(private prisma: PrismaService) { }

    async createGuest(data: { amount: number, campaignId: string, name: string, contact: string, prayer?: string }) {
        return this.prisma.donation.create({
            data: {
                amount: data.amount,
                campaignId: data.campaignId,
                guestName: data.name,
                guestPhone: data.contact,
                prayer: data.prayer || null,
                paymentStatus: 'PENDING',
                prayerStatus: 'PENDING'
            }
        });
    }

    async verify(id: string, data: { paymentStatus: 'SUCCESS' | 'FAILED', prayerStatus: 'APPROVED' | 'REJECTED', prayer?: string }) {
        const donation = await this.prisma.donation.findUnique({ where: { id } });
        if (!donation) throw new NotFoundException('Donation not found');

        // Update campaign amount only if payment becomes SUCCESS for the first time
        if (data.paymentStatus === 'SUCCESS' && donation.paymentStatus !== 'SUCCESS') {
            await this.prisma.campaign.update({
                where: { id: donation.campaignId },
                data: { currentAmount: { increment: donation.amount } }
            });
        }

        return this.prisma.donation.update({
            where: { id },
            data: {
                paymentStatus: data.paymentStatus,
                prayerStatus: data.prayerStatus,
                prayer: data.prayer !== undefined ? data.prayer : donation.prayer
            }
        });
    }

    async findAll() {
        // Fetch all donations, ordered by latest
        return this.prisma.donation.findMany({
            orderBy: {
                createdAt: 'desc'
            },
            include: {
                user: {
                    select: {
                        id: true,
                        name: true,
                        email: true
                    }
                },
                campaign: {
                    select: {
                        id: true,
                        title: true
                    }
                }
            }
        });
    }

    async updatePrayerStatus(id: string, status: 'APPROVED' | 'REJECTED') {
        const donation = await this.prisma.donation.findUnique({ where: { id } });
        if (!donation) {
            throw new NotFoundException('Donation not found');
        }

        return this.prisma.donation.update({
            where: { id },
            data: {
                prayerStatus: status
            }
        });
    }

    async updatePrayer(id: string, prayer: string) {
        const donation = await this.prisma.donation.findUnique({ where: { id } });
        if (!donation) {
            throw new NotFoundException('Donation not found');
        }

        return this.prisma.donation.update({
            where: { id },
            data: {
                prayer,
                prayerStatus: 'PENDING' // Reset to pending if updated
            }
        });
    }

    async findAllApprovedPrayers() {
        return this.prisma.donation.findMany({
            where: {
                prayerStatus: 'APPROVED'
            },
            orderBy: {
                createdAt: 'desc'
            },
            include: {
                user: {
                    select: {
                        name: true
                    }
                }
            }
        });
    }

    async incrementAmen(id: string) {
        return this.prisma.donation.update({
            where: { id },
            data: {
                amenCount: {
                    increment: 1
                }
            }
        });
    }
}
