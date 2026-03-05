import { Controller, Get, Post, Patch, Param, Body, UseGuards, Query, Request, Res, UsePipes } from '@nestjs/common';
import { DonationService } from './donation.service';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { PrayerValidationPipe } from './pipes/prayer-validation.pipe';
import { Roles } from '../auth/roles.decorator';
import { RolesGuard } from '../auth/roles.guard';
import { Role } from '@prisma/client';
import type { Response } from 'express';

@Controller('donations')
export class DonationController {
    constructor(private readonly donationService: DonationService) { }

    @UseGuards(JwtAuthGuard, RolesGuard)
    @Roles(Role.ADMIN)
    @Get()
    findAll() {
        return this.donationService.findAll();
    }

    @UseGuards(JwtAuthGuard)
    @Get('my-amens')
    getMyAmens(@Request() req: any) {
        return this.donationService.getMyAmens(req.user.userId);
    }

    @Post('webhook')
    async midtransWebhook(@Body() body: any) {
        return this.donationService.handleMidtransWebhook(body);
    }

    @Get('sync-midtrans/:orderId')
    syncMidtrans(@Param('orderId') orderId: string) {
        return this.donationService.syncMidtransStatus(orderId);
    }

    @UseGuards(JwtAuthGuard)
    @Post()
    @UsePipes(new PrayerValidationPipe())
    async create(
        @Request() req: any,
        @Body() body: {
            amount: number,
            campaignId: string,
            name: string,
            phone?: string,
            email?: string,
            prayer?: string,
            isAnonymous?: boolean
        }
    ) {
        return this.donationService.createGuest({ ...body, userId: req.user.userId });
    }

    @Post('guest')
    @UsePipes(new PrayerValidationPipe())
    async createGuest(
        @Request() req: any,
        @Body() body: {
            amount: number,
            campaignId: string,
            name: string,
            phone?: string,
            email?: string,
            prayer?: string,
            isAnonymous?: boolean,
            userId?: string // Fallback if provided
        }
    ) {
        // userId from body if frontend passed it from localStorage but without token (unlikely but safe)
        const userId = body.userId || undefined;

        // The service already handles isAnonymous and guestName.
        return this.donationService.createGuest({ ...body, userId });
    }

    @UseGuards(JwtAuthGuard, RolesGuard)
    @Roles(Role.ADMIN)
    @Patch(':id/verify')
    verifyDonation(@Param('id') id: string, @Body() body: { paymentStatus: 'SUCCESS' | 'FAILED', prayerStatus: 'APPROVED' | 'REJECTED', prayer?: string }) {
        return this.donationService.verify(id, body);
    }

    @Patch(':id/confirm-mock')
    confirmMock(@Param('id') id: string) {
        // Automatically set to SUCCESS for mock/simulation purposes
        // This simulates a callback from a payment gateway, so usually it's public (secured by signature, effectively 'public' endpoint)
        return this.donationService.verify(id, {
            paymentStatus: 'SUCCESS',
            prayerStatus: 'APPROVED'
        });
    }

    @UseGuards(JwtAuthGuard, RolesGuard)
    @Roles(Role.ADMIN)
    @Patch(':id/status')
    updatePrayerStatus(@Param('id') id: string, @Body() body: { status: 'APPROVED' | 'REJECTED' }) {
        return this.donationService.updatePrayerStatus(id, body.status);
    }

    @Patch(':id/prayer')
    @UsePipes(new PrayerValidationPipe())
    updatePrayer(@Param('id') id: string, @Body() body: { prayer: string }) {
        return this.donationService.updatePrayer(id, body.prayer);
    }

    @UseGuards(JwtAuthGuard)
    @Patch(':id/amen')
    async incrementAmen(@Param('id') id: string, @Request() req: any) {
        return this.donationService.incrementAmen(id, req.user.userId);
    }

    @Get('prayers')
    getPublicPrayers() {
        return this.donationService.findAllApprovedPrayers();
    }

    @Get(':id/invoice')
    async downloadInvoice(@Param('id') id: string, @Res() res: Response) {
        const buffer = await this.donationService.generateInvoicePDF(id);
        res.set({
            'Content-Type': 'application/pdf',
            'Content-Disposition': `attachment; filename=invoice-${id.slice(0, 8)}.pdf`,
            'Content-Length': buffer.length,
        });
        res.end(buffer);
    }

    @UseGuards(JwtAuthGuard, RolesGuard)
    @Roles(Role.ADMIN)
    @Post(':id/retry-side-effects')
    retrySideEffects(@Param('id') id: string) {
        return this.donationService.retryDonationSideEffects(id);
    }
}
