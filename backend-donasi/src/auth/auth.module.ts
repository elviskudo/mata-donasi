import { Module } from '@nestjs/common';
import { AuthService } from './auth.service';
import { AuthController } from './auth.controller';
import { PrismaModule } from '../prisma/prisma.module';
import { PassportModule } from '@nestjs/passport';
import { JwtModule } from '@nestjs/jwt';
import { JwtStrategy } from './jwt.strategy';
import { GoogleStrategy } from './google.strategy';
import { MailModule } from '../mail/mail.module';
import { ConfigModule } from '@nestjs/config';
import { TwoFactorAuthenticationService } from './two-factor-authentication.service';
import { WhatsappModule } from '../whatsapp/whatsapp.module';

@Module({
    imports: [
        PrismaModule,
        PassportModule,
        MailModule,
        ConfigModule,
        WhatsappModule,
        JwtModule.register({
            secret: process.env.JWT_SECRET || 'super_secret_donasi_app_key_2026',
            signOptions: { expiresIn: '7d' },
        }),
    ],
    providers: [AuthService, JwtStrategy, GoogleStrategy, TwoFactorAuthenticationService],
    controllers: [AuthController],
    exports: [AuthService, TwoFactorAuthenticationService],
})
export class AuthModule { }
