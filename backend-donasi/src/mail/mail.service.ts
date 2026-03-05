import { Injectable } from '@nestjs/common';
import { MailerService } from '@nestjs-modules/mailer';
import { SettingService } from '../setting/setting.service';

@Injectable()
export class MailService {
    constructor(
        private mailerService: MailerService,
        private settingService: SettingService,
    ) { }

    private async getBaseTemplate(content: string, title: string) {
        // Ambil konfigurasi dari database pengaturan sistem
        const setting = await this.settingService.getSettings();
        const platformName = setting?.siteName || 'Mata Donasi';
        const address = setting?.address || 'Indonesia';
        const contactEmail = setting?.email || '';

        return `
        <!DOCTYPE html>
        <html>
        <head>
            <meta charset="utf-8">
            <style>
                body { font-family: 'Inter', -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; line-height: 1.6; color: #333; margin: 0; padding: 0; background-color: #f4f7f6; }
                .container { max-width: 600px; margin: 20px auto; background: #ffffff; border-radius: 16px; overflow: hidden; box-shadow: 0 10px 25px rgba(0,0,0,0.05); }
                .header { background: linear-gradient(135deg, #00BA88 0%, #00966D 100%); padding: 40px 20px; text-align: center; color: white; }
                .header h1 { margin: 0; font-size: 24px; font-weight: 700; letter-spacing: -0.5px; }
                .content { padding: 40px 30px; }
                .footer { background: #f9fbfb; padding: 20px; text-align: center; color: #888; font-size: 13px; border-top: 1px solid #edf2f2; }
                .btn { display: inline-block; padding: 12px 24px; background-color: #00BA88; color: white !important; text-decoration: none; border-radius: 8px; font-weight: 600; margin-top: 20px; }
                .card { background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 12px; padding: 20px; margin: 20px 0; }
                .label { color: #64748b; font-size: 12px; text-transform: uppercase; letter-spacing: 1px; font-weight: 600; margin-bottom: 4px; }
                .value { color: #1e293b; font-size: 16px; font-weight: 600; }
                .divider { height: 1px; background: #e2e8f0; margin: 15px 0; }
                .amount { color: #00BA88; font-size: 28px; font-weight: 800; }
            </style>
        </head>
        <body>
            <div class="container">
                <div class="header">
                    <h1>${title}</h1>
                </div>
                <div class="content">
                    ${content}
                </div>
                <div class="footer">
                    &copy; ${new Date().getFullYear()} ${platformName}. Menghubungkan Kebaikan.<br>
                    ${address}${contactEmail ? `<br><a href="mailto:${contactEmail}" style="color: #00BA88; text-decoration: none;">${contactEmail}</a>` : ''}
                </div>
            </div>
        </body>
        </html>
        `;
    }

    async sendWelcomeEmail(user: any) {
        const setting = await this.settingService.getSettings();
        const platformName = setting?.siteName || 'Mata Donasi';

        const content = `
            <h2 style="margin-top: 0; color: #1e293b;">Halo, ${user.name}! 👋</h2>
            <p>Selamat datang di <strong>${platformName}</strong>. Kami sangat senang Anda telah bergabung sebagai Pejuang Kebaikan.</p>
            <p>Bersama kita bisa membantu memberikan dampak nyata bagi pendidikan, kesehatan, dan kesejahteraan sesama yang membutuhkan.</p>
            <div style="text-align: center;">
                <a href="http://localhost:3000" class="btn">Mulai Berdonasi</a>
            </div>
            <p style="margin-top: 30px; font-size: 14px; color: #64748b;">Dapatkan kabar terbaru dari setiap kampanye yang Anda dukung langsung di dashboard Anda.</p>
        `;

        console.log(`Sending Welcome email to ${user.email}...`);
        try {
            const result = await this.mailerService.sendMail({
                to: user.email,
                subject: `Selamat Datang di ${platformName}! 🌟`,
                html: await this.getBaseTemplate(content, 'Selamat Datang!'),
            });
            console.log(`Welcome email sent successfully: ${result.messageId}`);
        } catch (error) {
            console.error(`ERROR: Failed to send Welcome email to ${user.email}`);
            console.error(`Error details: ${error.message}`);
            throw error;
        }
    }

    async sendDonationInvoice(donation: any, campaign: any, recipient: { email: string, name: string }) {
        const amountFormatted = `Rp ${Number(donation.amount).toLocaleString('id-ID')}`;

        const content = `
            <h2 style="margin-top: 0; color: #1e293b;">Terima Kasih, ${recipient.name || 'Orang Baik'}! ❤️</h2>
            <p>Donasi Anda telah kami terima dan akan segera disalurkan untuk program:</p>
            <h3 style="color: #00BA88; margin-bottom: 30px;">${campaign.title}</h3>
            
            <div class="card">
                <div class="label">Total Donasi</div>
                <div class="amount">${amountFormatted}</div>
                
                <div class="divider"></div>
                
                <div style="display: flex; justify-content: space-between; flex-wrap: wrap;">
                    <div style="flex: 1; min-width: 140px; margin-bottom: 15px;">
                        <div class="label">ID Transaksi</div>
                        <div class="value">#${donation.id.slice(0, 8).toUpperCase()}</div>
                    </div>
                    <div style="flex: 1; min-width: 140px; margin-bottom: 15px;">
                        <div class="label">Tanggal</div>
                        <div class="value">${new Date(donation.createdAt).toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' })}</div>
                    </div>
                </div>
            </div>

            <p style="font-size: 15px; color: #475569;">Donasi yang Anda berikan sangat berarti dan akan membawa senyuman bagi mereka yang membutuhkan.</p>
            
            <div style="text-align: center; margin-top: 30px;">
                <a href="http://localhost:3001/donations/${donation.id}/invoice" class="btn">Download Invoice (PDF)</a>
            </div>
        `;

        console.log(`Sending Donation Invoice email to ${recipient.email}...`);
        try {
            const result = await this.mailerService.sendMail({
                to: recipient.email,
                subject: `[INVOICE] Donasi Berhasil: ${campaign.title}`,
                html: await this.getBaseTemplate(content, 'Invoice Donasi'),
            });
            console.log(`Donation Invoice email sent successfully: ${result.messageId}`);
        } catch (error) {
            console.error(`ERROR: Failed to send Donation Invoice email to ${recipient.email}`);
            console.error(`Error details: ${error.message}`);
            if (error.response) console.error(`Server response: ${error.response}`);
            throw error; // Re-throw to caller (e.g., donation service)
        }
    }

    async sendAdminInvitationEmail(email: string, password: string) {
        const setting = await this.settingService.getSettings();
        const platformName = setting?.siteName || 'Mata Donasi';

        const content = `
            <h2 style="margin-top: 0; color: #1e293b;">Halo, Admin Baru! 👋</h2>
            <p>Selamat, Anda telah diundang untuk menjadi bagian dari tim Admin <strong>${platformName}</strong>.</p>
            <p>Gunakan kredensial berikut untuk masuk ke dashboard admin:</p>
            
            <div style="background: #f8fafc; padding: 20px; border-radius: 8px; margin: 20px 0; border: 1px solid #e2e8f0;">
                <div style="margin-bottom: 10px;">
                    <span style="display: block; font-size: 12px; color: #64748b; font-weight: 600; text-transform: uppercase;">Email</span>
                    <strong style="color: #334155; font-size: 16px;">${email}</strong>
                </div>
                <div>
                    <span style="display: block; font-size: 12px; color: #64748b; font-weight: 600; text-transform: uppercase;">Password Sementara</span>
                    <strong style="color: #334155; font-size: 16px; font-family: monospace; background: #e2e8f0; padding: 4px 8px; border-radius: 4px;">${password}</strong>
                </div>
            </div>

            <p style="color: #ef4444; font-size: 13px; font-weight: 600;">⚠️ Segera ganti password Anda setelah login pertama kali demi keamanan akun.</p>

            <div style="text-align: center; margin-top: 30px;">
                <a href="http://localhost:3000/admin/login" class="btn" style="background-color: #0070f3;">Login ke Dashboard</a>
            </div>
        `;

        try {
            await this.mailerService.sendMail({
                to: email,
                subject: `Undangan Admin ${platformName} 🛡️`,
                html: await this.getBaseTemplate(content, 'Undangan Admin'),
            });
            console.log(`Admin invitation sent to ${email}`);
        } catch (error) {
            console.error(`Failed to send admin invitation: ${error.message}`);
        }
    }

    async sendOtpEmail(email: string, otp: string) {
        const setting = await this.settingService.getSettings();
        const platformName = setting?.siteName || 'Mata Donasi';

        const content = `
            <h2 style="margin-top: 0; color: #1e293b;">Kode Verifikasi Anda</h2>
            <p>Gunakan kode OTP berikut untuk masuk ke akun Anda. Kode ini berlaku selama 10 menit.</p>
            
            <div style="text-align: center; margin: 30px 0;">
                <div style="display: inline-block; background: #f1f5f9; padding: 20px 40px; border-radius: 12px; border: 2px dashed #cbd5e1;">
                    <span style="font-size: 32px; font-weight: 800; letter-spacing: 12px; color: #1e293b; font-family: monospace;">${otp}</span>
                </div>
            </div>

            <p style="color: #64748b; font-size: 13px;">Jika Anda tidak merasa melakukan permintaan ini, segera hubungi tim dukungan kami.</p>
        `;

        try {
            await this.mailerService.sendMail({
                to: email,
                subject: `[${platformName}] Kode OTP Verifikasi Login`,
                html: await this.getBaseTemplate(content, 'Verifikasi Akun'),
            });
            console.log(`OTP sent to ${email}`);
        } catch (error) {
            console.error(`Failed to send OTP email: ${error.message}`);
        }
    }
}
