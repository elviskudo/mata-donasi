import { Injectable, Logger } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { SettingService } from '../setting/setting.service';

@Injectable()
export class WhatsappService {
    private readonly logger = new Logger(WhatsappService.name);

    constructor(
        private prisma: PrismaService,
        private settingService: SettingService,
    ) { }

    async sendMessage(to: string, message: string, mediaUrl?: string) {
        const settings = await this.settingService.getSettings();
        if (!settings.waNotif) {
            this.logger.log('WhatsApp notification is disabled in settings.');
            return;
        }

        // --- NORMALIZATION: Strict Phone Formatting ---
        let formattedPhone = to.replace(/[^\d]/g, ''); // Remove non-digits

        if (formattedPhone.startsWith('0')) {
            formattedPhone = '62' + formattedPhone.slice(1);
        } else if (formattedPhone.startsWith('8')) {
            formattedPhone = '62' + formattedPhone;
        }

        if (!/^(62)8[1-9][0-9]{7,11}$/.test(formattedPhone)) {
            this.logger.warn(`Invalid phone format attempt: ${to}`);
            return; // Or throw error
        }

        this.logger.log(`Sending real WhatsApp message via Fonnte to ${formattedPhone}...`);

        try {
            const formData = new URLSearchParams();
            formData.append('target', formattedPhone);
            formData.append('message', message);
            if (mediaUrl) {
                formData.append('url', mediaUrl);
            }
            formData.append('delay', '2');
            formData.append('countryCode', '62');

            const response = await fetch('https://api.fonnte.com/send', {
                method: 'POST',
                headers: {
                    'Authorization': (settings as any).waGatewayKey
                },
                body: formData,
            });

            const result: any = await response.json();

            if (!response.ok || !result.status) {
                this.logger.error(`Fonnte API Error for ${formattedPhone}: ${JSON.stringify(result)}`);
            } else {
                this.logger.log(`WhatsApp message sent successfully to ${formattedPhone}`);
            }

            return result;
        } catch (error) {
            this.logger.error(`Failed to connect to Fonnte Gateway: ${error.message}`);
            throw error;
        }
    }

    async sendCertificate(to: string, userName: string, certificateUrl: string) {
        const message = `Halo ${userName}! Terima kasih banyak atas donasi luar biasa Anda. Sebagai apresiasi, kami mengirimkan Sertifikat Penghargaan sebagai Top Contributor. Semoga berkah!`;
        return this.sendMessage(to, message, certificateUrl);
    }

    async sendOtp(to: string, otp: string) {
        const message = `Kode OTP Verifikasi MataDonasi Anda adalah: *${otp}*. Kode ini berlaku selama 10 menit. Jangan berikan kode ini kepada siapapun demi keamanan akun Anda.`;
        return this.sendMessage(to, message);
    }
}
