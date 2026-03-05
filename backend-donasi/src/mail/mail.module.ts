import { Module } from '@nestjs/common';
import { MailerModule } from '@nestjs-modules/mailer';
import { MailService } from './mail.service';
import { ConfigService, ConfigModule } from '@nestjs/config';
import { SettingModule } from '../setting/setting.module';

@Module({
    imports: [
        SettingModule,
        MailerModule.forRootAsync({
            imports: [ConfigModule],
            useFactory: async (config: ConfigService) => {
                const host = config.get<string>('SMTP_HOST') || 'smtp.gmail.com';

                return {
                    transport: {
                        host: host,
                        port: parseInt(config.get<string>('SMTP_PORT') || '587'),
                        secure: false, // true for 465, false for other ports
                        auth: {
                            user: config.get<string>('SMTP_USER') || '',
                            // Automatically remove spaces from App Passwords often copy-pasted from Google
                            pass: (config.get<string>('SMTP_PASS') || '').replace(/\s/g, ''),
                        },
                        tls: {
                            // Do not fail on invalid certs
                            rejectUnauthorized: false
                        }
                    },
                    defaults: {
                        from: `"Mata Donasi" <${config.get<string>('SMTP_USER')}>`,
                    },
                };
            },
            inject: [ConfigService],
        }),
    ],
    providers: [MailService],
    exports: [MailService],
})
export class MailModule { }
