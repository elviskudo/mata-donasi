import { Controller, Post, Body, UnauthorizedException, Get, UseGuards, Req, Res, Patch } from '@nestjs/common';
import { AuthService } from './auth.service';
import { AuthGuard } from '@nestjs/passport';

@Controller('auth')
export class AuthController {
    constructor(private authService: AuthService) { }

    @Post('login')
    async login(@Body() loginDto: any) {
        const user = await this.authService.validateUser(loginDto.email, loginDto.password);
        if (!user) {
            throw new UnauthorizedException('Invalid credentials');
        }
        return this.authService.login(user);
    }

    @Post('register')
    async register(@Body() registerDto: any) {
        return this.authService.register(registerDto);
    }

    @Get('google')
    @UseGuards(AuthGuard('google'))
    async googleAuth(@Req() req: any) {
        // Guard handles redirect to Google
    }

    @Get('google/callback')
    @UseGuards(AuthGuard('google'))
    async googleAuthRedirect(@Req() req: any, @Res() res: any) {
        const result = await this.authService.validateGoogleUser(req.user);

        if (result.phoneNumberRequired) {
            return res.redirect(`http://localhost:3000/login?phoneNumberRequired=true&userId=${result.userId}`);
        }

        if (result.mfa_required) {
            return res.redirect(`http://localhost:3000/login?mfa_required=true&userId=${result.userId}`);
        }

        // Redirect to frontend with token
        const token = result.access_token;
        const userData = encodeURIComponent(JSON.stringify(result.user));
        return res.redirect(`http://localhost:3000/login?token=${token}&user=${userData}`);
    }
    @Post('2fa/authenticate')
    async authenticate2fa(@Body() body: { userId: string, code: string }) {
        return this.authService.authenticate2fa(body.userId, body.code);
    }

    @Patch('setup-phone')
    async setupPhone(@Body() body: { userId: string, phoneNumber: string }) {
        return this.authService.setupPhone(body.userId, body.phoneNumber);
    }
}
