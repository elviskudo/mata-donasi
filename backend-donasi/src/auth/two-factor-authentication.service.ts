import { Injectable } from '@nestjs/common';
const { authenticator } = require('otplib');
import { User } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import * as qrcode from 'qrcode';

@Injectable()
export class TwoFactorAuthenticationService {
    constructor(private readonly prisma: PrismaService) { }

    public async generateTwoFactorAuthenticationSecret(user: any) {
        const secret = authenticator.generateSecret();

        const otpauthUrl = authenticator.keyuri(
            user.email,
            'Mata Donasi',
            secret,
        );

        await this.prisma.user.update({
            where: { id: user.id },
            data: { twoFactorAuthenticationSecret: secret }
        });

        return {
            secret,
            otpauthUrl
        }
    }

    public async pipeQrCodeStream(otpauthUrl: string) {
        return qrcode.toDataURL(otpauthUrl);
    }

    public isTwoFactorAuthenticationCodeValid(twoFactorAuthenticationCode: string, user: any) {
        return authenticator.verify({
            token: twoFactorAuthenticationCode,
            secret: user.twoFactorAuthenticationSecret,
        });
    }
}
