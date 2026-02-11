import { Module } from '@nestjs/common';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { PrismaModule } from './prisma/prisma.module';
import { CampaignModule } from './campaign/campaign.module';
import { AuthModule } from './auth/auth.module';
import { WalletModule } from './wallet/wallet.module';
import { UserModule } from './user/user.module';
import { DonationModule } from './donation/donation.module';

@Module({
  imports: [PrismaModule, CampaignModule, AuthModule, WalletModule, UserModule, DonationModule],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule { }
