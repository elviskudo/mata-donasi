
import { Controller, Get, Patch, Body, UseGuards, Req } from '@nestjs/common';
import { UserService } from './user.service';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';

@Controller('user')
@UseGuards(JwtAuthGuard)
export class UserController {
    constructor(private readonly userService: UserService) { }

    @Get('profile')
    async getProfile(@Req() req: any) {
        return this.userService.findProfile(req.user.userId);
    }

    @Patch('profile')
    async updateProfile(@Req() req: any, @Body() data: { name: string }) {
        return this.userService.updateProfile(req.user.userId, data);
    }

    @Get('donations')
    async getDonations(@Req() req: any) {
        return this.userService.getDonationHistory(req.user.userId);
    }
}
