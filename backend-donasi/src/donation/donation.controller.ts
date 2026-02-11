import { Controller, Get, Post, Patch, Param, Body, UseGuards, Query } from '@nestjs/common';
import { DonationService } from './donation.service';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';

@Controller('donations')
export class DonationController {
    constructor(private readonly donationService: DonationService) { }

    @UseGuards(JwtAuthGuard)
    @Get()
    findAll() {
        return this.donationService.findAll();
    }

    @Post('guest')
    createGuest(@Body() body: { amount: number, campaignId: string, name: string, contact: string, prayer?: string }) {
        return this.donationService.createGuest(body);
    }

    @UseGuards(JwtAuthGuard)
    @Patch(':id/verify')
    verifyDonation(@Param('id') id: string, @Body() body: { paymentStatus: 'SUCCESS' | 'FAILED', prayerStatus: 'APPROVED' | 'REJECTED', prayer?: string }) {
        return this.donationService.verify(id, body);
    }

    @UseGuards(JwtAuthGuard)
    @Patch(':id/status')
    updatePrayerStatus(@Param('id') id: string, @Body() body: { status: 'APPROVED' | 'REJECTED' }) {
        return this.donationService.updatePrayerStatus(id, body.status);
    }

    @Patch(':id/prayer')
    updatePrayer(@Param('id') id: string, @Body() body: { prayer: string }) {
        return this.donationService.updatePrayer(id, body.prayer);
    }

    @Get('prayers')
    getPublicPrayers() {
        return this.donationService.findAllApprovedPrayers();
    }

    @Patch(':id/amen')
    incrementAmen(@Param('id') id: string) {
        return this.donationService.incrementAmen(id);
    }
}
