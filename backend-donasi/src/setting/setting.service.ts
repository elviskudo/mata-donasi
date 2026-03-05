import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class SettingService {
    constructor(private prisma: PrismaService) { }

    async getSettings() {
        let setting = await this.prisma.setting.findUnique({ where: { id: 'global' } });
        if (!setting) {
            setting = await this.prisma.setting.create({ data: { id: 'global' } });
        }
        return setting;
    }

    async updateSettings(data: any) {
        let setting = await this.prisma.setting.findUnique({ where: { id: 'global' } });
        if (!setting) {
            setting = await this.prisma.setting.create({ data: { id: 'global' } });
        }
        return this.prisma.setting.update({
            where: { id: setting.id },
            data,
        });
    }
}
