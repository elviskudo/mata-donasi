import { Module } from '@nestjs/common';
import { WhatsappService } from './whatsapp.service';
import { PrismaModule } from '../prisma/prisma.module';
import { SettingModule } from '../setting/setting.module';

@Module({
    imports: [PrismaModule, SettingModule],
    providers: [WhatsappService],
    exports: [WhatsappService],
})
export class WhatsappModule { }
