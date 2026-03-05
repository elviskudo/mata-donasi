import { PassportStrategy } from '@nestjs/passport';
import { Strategy, VerifyCallback } from 'passport-google-oauth20';
import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

@Injectable()
export class GoogleStrategy extends PassportStrategy(Strategy, 'google') {
    constructor(configService: ConfigService) {
        super({
            clientID: configService.get<string>('GOOGLE_CLIENT_ID') || '',
            clientSecret: configService.get<string>('GOOGLE_CLIENT_SECRET') || '',
            callbackURL: configService.get<string>('GOOGLE_CALLBACK_URL') || 'http://localhost:3001/auth/google/callback',
            scope: ['email', 'profile'],
        });
    }

    async validate(
        accessToken: string,
        refreshToken: string,
        profile: any,
        done: VerifyCallback,
    ): Promise<any> {
        const { name, emails, id, photos } = profile;
        const user = {
            googleId: id,
            email: emails && emails.length > 0 ? emails[0].value : null,
            firstName: name?.givenName,
            lastName: name?.familyName,
            fullName: `${name?.givenName || ''} ${name?.familyName || ''}`.trim(),
            picture: photos && photos.length > 0 ? photos[0].value : null,
            accessToken,
        };
        done(null, user);
    }
}
