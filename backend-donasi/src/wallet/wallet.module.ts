import { Module } from '@nestjs/common';
import { WalletController } from './wallet.controller';
import { WalletService } from './wallet.service';
import { PrismaModule } from '../prisma/prisma.module';
import { MailModule } from '../mail/mail.module';
import { SettingModule } from '../setting/setting.module';

@Module({
    imports: [PrismaModule, MailModule, SettingModule],
    controllers: [WalletController],
    providers: [WalletService],
})
export class WalletModule { }
