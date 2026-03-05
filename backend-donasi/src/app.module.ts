import { Module } from '@nestjs/common';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { PrismaModule } from './prisma/prisma.module';
import { CampaignModule } from './campaign/campaign.module';
import { AuthModule } from './auth/auth.module';
import { WalletModule } from './wallet/wallet.module';
import { UserModule } from './user/user.module';
import { DonationModule } from './donation/donation.module';
import { ConfigModule } from '@nestjs/config';
import { SettingModule } from './setting/setting.module';
import { DisbursementModule } from './disbursement/disbursement.module';
import { WhatsappModule } from './whatsapp/whatsapp.module';
import { CertificateModule } from './certificate/certificate.module';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    PrismaModule,
    CampaignModule,
    AuthModule,
    WalletModule,
    UserModule,
    DonationModule,
    SettingModule,
    DisbursementModule,
    WhatsappModule,
    CertificateModule
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule { }
