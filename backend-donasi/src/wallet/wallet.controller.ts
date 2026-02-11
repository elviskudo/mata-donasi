import { Controller, Get, Post, Body, UseGuards, Req } from '@nestjs/common';
import { WalletService } from './wallet.service';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';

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
    @Post('pay')
    pay(@Req() req, @Body() body: { amount: number, campaignId: string, prayer?: string }) {
        return this.walletService.pay(req.user.userId, Number(body.amount), body.campaignId, body.prayer);
    }
}
