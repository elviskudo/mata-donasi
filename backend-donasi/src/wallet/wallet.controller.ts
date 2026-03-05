import { Controller, Get, Post, Body, UseGuards, Req, UsePipes, Patch, Param } from '@nestjs/common';
import { WalletService } from './wallet.service';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { RolesGuard } from '../auth/roles.guard';
import { Roles } from '../auth/roles.decorator';
import { Role } from '@prisma/client';
import { PrayerValidationPipe } from '../donation/pipes/prayer-validation.pipe';

@Controller('wallet')
export class WalletController {
    constructor(private readonly walletService: WalletService) { }

    @UseGuards(JwtAuthGuard)
    @Get('balance')
    getBalance(@Req() req) {
        return this.walletService.getBalance(req.user.userId);
    }

    @UseGuards(JwtAuthGuard)
    @Post('topup')
    topUp(@Req() req, @Body() body: { amount: number }) {
        return this.walletService.topUp(req.user.userId, Number(body.amount));
    }

    @UseGuards(JwtAuthGuard)
    @Post('mock-topup')
    mockTopUp(@Req() req, @Body() body: { amount: number }) {
        return this.walletService.mockTopUp(req.user.userId, Number(body.amount));
    }

    @UseGuards(JwtAuthGuard)
    @Get('transactions')
    getTransactions(@Req() req) {
        return this.walletService.getTransactions(req.user.userId);
    }

    @UseGuards(JwtAuthGuard)
    @Post('pay')
    @UsePipes(new PrayerValidationPipe())
    pay(@Req() req, @Body() body: { amount: number, campaignId: string, prayer?: string, isAnonymous?: boolean }) {
        return this.walletService.pay(req.user.userId, Number(body.amount), body.campaignId, body.prayer, body.isAnonymous);
    }

    @UseGuards(JwtAuthGuard)
    @Get('saved-banks')
    getSavedBanks(@Req() req) {
        return this.walletService.getSavedBanks(req.user.userId);
    }

    @UseGuards(JwtAuthGuard)
    @Patch('saved-banks/:id/delete')
    deleteSavedBank(@Req() req, @Param('id') id: string) {
        return this.walletService.deleteSavedBank(req.user.userId, id);
    }

    // --- WITHDRAWAL ENDPOINTS (REVAMPED) ---

    @UseGuards(JwtAuthGuard)
    @Post('withdraw')
    requestWithdrawal(@Req() req, @Body() body: { amount: number, bankName: string, bankAccountNumber: string, bankAccountName: string }) {
        return this.walletService.requestWithdrawal(req.user.userId, body);
    }

    // Role: Finance / Admin - List all for monitoring
    @UseGuards(JwtAuthGuard, RolesGuard)
    @Roles(Role.ADMIN, Role.OWNER)
    @Get('withdrawals/admin')
    getAllWithdrawals() {
        return this.walletService.getAllWithdrawals();
    }

    // Role: Finance / Admin - Approve and Issue Invoice
    @UseGuards(JwtAuthGuard, RolesGuard)
    @Roles(Role.ADMIN, Role.OWNER)
    @Patch('withdrawals/:id/approve')
    approveWithdrawal(@Param('id') id: string, @Body() body: { adminNotes?: string }) {
        return this.walletService.approveWithdrawal(id, body.adminNotes);
    }

    // Role: Bank Admin / External - List only Approved for processing
    @UseGuards(JwtAuthGuard, RolesGuard)
    @Roles(Role.ADMIN, Role.OWNER)
    @Get('withdrawals/bank-queue')
    getBankQueue() {
        return this.walletService.getBankQueue();
    }

    // Role: Bank Admin / External - Finalize the transfer
    @UseGuards(JwtAuthGuard, RolesGuard)
    @Roles(Role.ADMIN, Role.OWNER)
    @Patch('withdrawals/:id/complete')
    completeWithdrawal(@Param('id') id: string, @Body() body: { bankReference?: string }) {
        return this.walletService.completeWithdrawal(id, body.bankReference);
    }

    // Role: Admin - Reject
    @UseGuards(JwtAuthGuard, RolesGuard)
    @Roles(Role.ADMIN, Role.OWNER)
    @Patch('withdrawals/:id/reject')
    rejectWithdrawal(@Param('id') id: string, @Body() body: { adminNotes: string }) {
        return this.walletService.rejectWithdrawal(id, body.adminNotes);
    }
}
