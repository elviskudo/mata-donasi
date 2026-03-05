import { Injectable, UnauthorizedException, ConflictException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcryptjs';
import { MailService } from '../mail/mail.service';
import { TwoFactorAuthenticationService } from './two-factor-authentication.service';
import { WhatsappService } from '../whatsapp/whatsapp.service';

@Injectable()
export class AuthService {
    constructor(
        private prisma: PrismaService,
        private jwtService: JwtService,
        private mailService: MailService,
        private tfaService: TwoFactorAuthenticationService,
        private whatsappService: WhatsappService,
    ) { }

    async validateUser(email: string, pass: string): Promise<any> {
        const user = await this.prisma.user.findUnique({
            where: { email },
        });

        if (user && user.password && (await bcrypt.compare(pass, user.password))) {
            const { password, ...result } = user;
            return result;
        }
        return null;
    }

    async register(data: any) {
        const existingUser = await this.prisma.user.findUnique({
            where: { email: data.email }
        });

        if (existingUser) {
            throw new ConflictException('Email sudah terdaftar');
        }

        const hashedPassword = await bcrypt.hash(data.password, 10);
        const user = await this.prisma.user.create({
            data: {
                email: data.email,
                password: hashedPassword,
                name: data.name,
                phoneNumber: data.phoneNumber,
                role: 'DONATUR',
            } as any
        });

        // Send Welcome Email
        try {
            await this.mailService.sendWelcomeEmail(user);
        } catch (error) {
            console.error('Failed to send welcome email:', error);
        }

        return this.login(user);
    }

    async validateGoogleUser(googleUser: any) {
        console.log('Validating Google User:', JSON.stringify(googleUser, null, 2));

        if (!googleUser.email) {
            throw new UnauthorizedException('Email tidak ditemukan dari akun Google Anda');
        }

        let user = await this.prisma.user.findUnique({
            where: { email: googleUser.email },
        });

        if (!user) {
            console.log('Creating new user from Google profile...');
            // Register new user via Google
            user = await this.prisma.user.create({
                data: {
                    email: googleUser.email,
                    name: googleUser.fullName || 'User Google',
                    googleId: googleUser.googleId,
                    avatarUrl: googleUser.picture || null, // Store initial Google avatar
                    role: 'DONATUR',
                },
            });
        } else if (!user.googleId) {
            console.log('Linking existing account to Google ID...');
            // Link existing account to Google
            user = await this.prisma.user.update({
                where: { id: user.id },
                data: { googleId: googleUser.googleId },
            });
        }

        // Extract only needed fields to avoid Decimal/Prisma object issues
        const plainUser = {
            id: user.id,
            email: user.email,
            name: user.name,
            role: user.role,
            avatarUrl: user.avatarUrl,
            phoneNumber: (user as any).phoneNumber,
            isTwoFactorAuthenticationEnabled: (user as any).isTwoFactorAuthenticationEnabled,
        };

        // Send Welcome Email (Non-blocking) if this was a registration/link event
        // We check if it's the first time we see this googleId for this user
        if (googleUser.googleId && (!user.googleId || !user.createdAt || (new Date().getTime() - new Date(user.createdAt).getTime() < 10000))) {
            this.mailService.sendWelcomeEmail(plainUser).catch(err =>
                console.error('Failed to send welcome email:', err)
            );
        }

        console.log('User validated successfully:', plainUser.id);
        return this.login(plainUser);
    }

    async login(user: any, isTwoFactorAuthenticated = false) {
        // Mewajibkan nomor telepon jika tidak ada
        if (!user.phoneNumber) {
            return {
                phoneNumberRequired: true,
                userId: user.id,
                email: user.email,
                name: user.name,
                role: user.role,
                avatarUrl: (user as any).avatarUrl,
            };
        }

        if (user.isTwoFactorAuthenticationEnabled && !isTwoFactorAuthenticated) {
            // Generate OTP 6 digit
            const otpCode = Math.floor(100000 + Math.random() * 900000).toString();
            const otpExpiresAt = new Date(Date.now() + 10 * 60 * 1000); // 10 menit

            // Workaround: Use raw SQL to bypass stale Prisma client validation for new fields (otpCode, otpExpiresAt)
            await (this.prisma as any).$executeRaw`
                UPDATE "User"
                SET "otpCode" = ${otpCode}, "otpExpiresAt" = ${otpExpiresAt}
                WHERE "id" = ${user.id}
            `;

            // Kirim via Email & WhatsApp
            this.mailService.sendOtpEmail(user.email, otpCode).catch(e => console.error('Error sending OTP Email:', e));
            if (user.phoneNumber) {
                this.whatsappService.sendOtp(user.phoneNumber, otpCode).catch(e => console.error('Error sending OTP WhatsApp:', e));
            }

            return {
                mfa_required: true,
                userId: user.id,
                email: user.email,
                name: user.name,
                role: user.role,
                avatarUrl: (user as any).avatarUrl,
            };
        }

        const payload = {
            email: user.email,
            sub: user.id,
            role: user.role,
            isTwoFactorAuthenticated: isTwoFactorAuthenticated
        };

        return {
            access_token: this.jwtService.sign(payload),
            user: {
                id: user.id,
                email: user.email,
                name: user.name,
                phoneNumber: (user as any).phoneNumber,
                avatarUrl: (user as any).avatarUrl,
                role: user.role,
                isTwoFactorAuthenticationEnabled: user.isTwoFactorAuthenticationEnabled
            },
        };
    }

    async authenticate2fa(userId: string, code: string) {
        // Fetch user basic data via Prisma
        const user = await this.prisma.user.findUnique({ where: { id: userId } }) as any;
        if (!user) {
            throw new UnauthorizedException('User tidak ditemukan');
        }

        // Fetch OTP fields via raw SQL since stale Prisma client doesn't expose them
        const otpRows: any[] = await (this.prisma as any).$queryRaw`
            SELECT "otpCode", "otpExpiresAt", "twoFactorAuthenticationSecret"
            FROM "User"
            WHERE "id" = ${userId}
        `;

        const otpData = otpRows[0];
        if (!otpData || !otpData.otpCode || !otpData.otpExpiresAt) {
            throw new UnauthorizedException('Sesi 2FA tidak valid atau sudah kedaluwarsa');
        }

        if (new Date() > new Date(otpData.otpExpiresAt)) {
            throw new UnauthorizedException('Kode OTP sudah kedaluwarsa');
        }

        if (otpData.otpCode !== code) {
            // Backup check with TOTP if they have app-based 2FA set up
            let isTotpValid = false;
            if (otpData.twoFactorAuthenticationSecret) {
                try {
                    isTotpValid = this.tfaService.isTwoFactorAuthenticationCodeValid(code, {
                        twoFactorAuthenticationSecret: otpData.twoFactorAuthenticationSecret
                    });
                } catch (e) {
                    console.error('TOTP verification error:', e);
                }
            }
            if (!isTotpValid) {
                throw new UnauthorizedException('Kode verifikasi tidak valid');
            }
        }

        // Clear OTP after successful use
        await (this.prisma as any).$executeRaw`
            UPDATE "User"
            SET "otpCode" = NULL, "otpExpiresAt" = NULL
            WHERE "id" = ${userId}
        `;

        return this.login(user, true);
    }

    async setupPhone(userId: string, phoneNumber: string) {
        const user = await this.prisma.user.update({
            where: { id: userId },
            data: { phoneNumber }
        });

        return this.login(user);
    }
}
