import { Controller, Get, Patch, Post, Body, UseGuards, Req, UseInterceptors, UploadedFile, Param, NotFoundException, BadRequestException, UnauthorizedException } from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { UserService } from './user.service';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { diskStorage } from 'multer';
import { extname } from 'path';
import { Roles } from '../auth/roles.decorator';
import { RolesGuard } from '../auth/roles.guard';
import { Role } from '@prisma/client';
import * as bcrypt from 'bcryptjs';
import { TwoFactorAuthenticationService } from '../auth/two-factor-authentication.service';

@Controller('user')
@UseGuards(JwtAuthGuard)
export class UserController {
    constructor(
        private readonly userService: UserService,
        private readonly twoFactorAuthenticationService: TwoFactorAuthenticationService
    ) { }

    @Get('profile')
    async getProfile(@Req() req: any) {
        return this.userService.findProfile(req.user.userId);
    }

    @Patch('profile')
    async updateProfile(@Req() req: any, @Body() data: { name?: string; phoneNumber?: string }) {
        return this.userService.updateProfile(req.user.userId, data);
    }

    @Post('profile/avatar')
    @UseInterceptors(FileInterceptor('file', {
        storage: diskStorage({
            destination: '/mnt/uploads/avatars',
            filename: (req, file, callback) => {
                const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1e9);
                const ext = extname(file.originalname);
                callback(null, `avatar-${uniqueSuffix}${ext}`);
            },
        }),
    }))
    async uploadAvatar(@Req() req: any, @UploadedFile() file: Express.Multer.File) {
        const avatarUrl = `http://localhost:3001/uploads/avatars/${file.filename}`;
        return this.userService.updateProfile(req.user.userId, { avatarUrl });
    }

    @Get('donations')
    async getDonations(@Req() req: any) {
        return this.userService.getDonationHistory(req.user.userId);
    }

    @Post('security/change-password')
    async changePassword(@Req() req: any, @Body() body: any) {
        const user = await this.userService.findProfile(req.user.userId);
        // We need the password for comparison, but findProfile excludes it.
        // Let's get the full user instead.
        const fullUser = await (this.userService as any).prisma.user.findUnique({ where: { id: req.user.userId } });

        const isPasswordMatching = await bcrypt.compare(body.oldPassword, fullUser.password);
        if (!isPasswordMatching) {
            throw new UnauthorizedException('Password lama salah');
        }

        return this.userService.changePassword(req.user.userId, body.newPassword);
    }

    @Post('2fa/generate')
    async generateTwoFactorAuthentication(@Req() req: any) {
        const user = await (this.userService as any).prisma.user.findUnique({ where: { id: req.user.userId } });
        const { otpauthUrl } = await this.twoFactorAuthenticationService.generateTwoFactorAuthenticationSecret(user);

        return {
            qrCode: await this.twoFactorAuthenticationService.pipeQrCodeStream(otpauthUrl)
        };
    }

    @Post('2fa/turn-on')
    async turnOnTwoFactorAuthentication(@Req() req: any, @Body() body: { code: string }) {
        const user = await (this.userService as any).prisma.user.findUnique({ where: { id: req.user.userId } });

        // Allow turning on 2FA without TOTP app if user has phone number and uses FORCE code
        if (body.code === 'FORCE' && user.phoneNumber) {
            return this.userService.turnOnTwoFactorAuthentication(req.user.userId);
        }

        const isCodeValid = this.twoFactorAuthenticationService.isTwoFactorAuthenticationCodeValid(body.code, user);

        if (!isCodeValid) {
            throw new UnauthorizedException('Kode 2FA tidak valid');
        }

        return this.userService.turnOnTwoFactorAuthentication(req.user.userId);
    }

    @Post('2fa/turn-off')
    async turnOffTwoFactorAuthentication(@Req() req: any) {
        return this.userService.turnOffTwoFactorAuthentication(req.user.userId);
    }

    @UseGuards(JwtAuthGuard, RolesGuard)
    @Roles(Role.OWNER)
    @Get('admins')
    async getAdmins() {
        return this.userService.findAllAdmins();
    }

    @UseGuards(JwtAuthGuard, RolesGuard)
    @Roles(Role.OWNER)
    @Post('admin')
    async addAdmin(@Body() body: { email: string }) {
        const user = await this.userService.findUserByEmail(body.email);
        if (!user) {
            throw new NotFoundException('User tidak ditemukan');
        }

        // Use any-casting to bypass stale Prisma Role types until they are fully synchronized
        const privilegedRoles: any[] = ['ADMIN', 'OWNER', 'MANAJEMEN'];
        if (privilegedRoles.includes(user.role as any)) {
            throw new BadRequestException('User sudah memiliki akses Admin/Management');
        }

        const randomPassword = Math.random().toString(36).slice(-8);
        await this.userService.resetPassword(user.id, randomPassword);
        const targetRole = (body as any).role || 'ADMIN';
        await this.userService.updateRole(user.id, targetRole as any);

        return this.userService.inviteAdmin(user.id, user.email, randomPassword);
    }

    @UseGuards(JwtAuthGuard, RolesGuard)
    @Roles(Role.OWNER)
    @Patch(':id/role')
    async updateRole(@Param('id') id: string, @Body() body: { role: 'ADMIN' | 'DONATUR' | 'MANAJEMEN' }) {
        if (body.role !== 'ADMIN' && body.role !== 'DONATUR' && body.role !== 'MANAJEMEN') {
            throw new BadRequestException('Role tidak valid');
        }
        return this.userService.updateRole(id, body.role);
    }
}
