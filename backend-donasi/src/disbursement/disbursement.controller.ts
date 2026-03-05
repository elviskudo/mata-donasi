import { Controller, Get, Post, Body, Param, UseGuards, Req, Patch } from '@nestjs/common';
import { DisbursementService, DisbursementStatus } from './disbursement.service';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { RolesGuard } from '../auth/roles.guard';
import { Roles } from '../auth/roles.decorator';
import { Role } from '@prisma/client';

@Controller('disbursements')
export class DisbursementController {
    constructor(private readonly disbursementService: DisbursementService) { }

    @UseGuards(JwtAuthGuard)
    @Get('available/:campaignId')
    getAvailable(@Param('campaignId') campaignId: string) {
        return this.disbursementService.getAvailableBalance(campaignId);
    }

    @UseGuards(JwtAuthGuard)
    @Post('request')
    createRequest(@Req() req: any, @Body() data: { campaignId: string, amount: number, purpose: string, method?: any, bankName?: string, bankAccountNumber?: string, bankAccountName?: string }) {
        return this.disbursementService.createRequest(req.user.userId, req.user.role, data);
    }

    @UseGuards(JwtAuthGuard, RolesGuard)
    @Roles(Role.ADMIN)
    @Get('admin/all')
    findAll() {
        return this.disbursementService.findAllRequests();
    }

    @UseGuards(JwtAuthGuard, RolesGuard)
    @Roles(Role.ADMIN)
    @Patch(':id/status')
    updateStatus(@Param('id') id: string, @Body() data: { status: DisbursementStatus, adminNotes?: string, receiptUrl?: string }) {
        return this.disbursementService.updateStatus(id, data.status, data.adminNotes, data.receiptUrl);
    }

    @Get('campaign/:id')
    getHistory(@Param('id') id: string) {
        return this.disbursementService.getCampaignHistory(id);
    }
}
