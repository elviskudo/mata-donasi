import { Module } from '@nestjs/common';
import { DonationService } from './donation.service';
import { DonationController } from './donation.controller';
import { PrismaModule } from '../prisma/prisma.module';
import { MailModule } from '../mail/mail.module';
import { DonationGateway } from './donation.gateway';
import { SettingModule } from '../setting/setting.module';
import { WhatsappModule } from '../whatsapp/whatsapp.module';
import { CertificateModule } from '../certificate/certificate.module';

@Module({
    imports: [PrismaModule, MailModule, SettingModule, WhatsappModule, CertificateModule],
    controllers: [DonationController],
    providers: [DonationService, DonationGateway],
    exports: [DonationService, DonationGateway]
})
export class DonationModule { }
