import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import nodemailer from 'nodemailer';
import type { Transporter } from 'nodemailer';

@Injectable()
export class MailService {
    private readonly transporter: Transporter;

    constructor(private readonly configService: ConfigService) {
        const port = Number(this.configService.getOrThrow<string>('SMTP_PORT'));
        const user = this.configService.get<string>('SMTP_USER');
        const pass = this.configService.get<string>('SMTP_PASSWORD');
        if (Boolean(user) !== Boolean(pass)) {
            throw new Error('Set both SMTP_USER and SMTP_PASSWORD, or leave both empty');
        }
        this.transporter = nodemailer.createTransport({
            host: this.configService.getOrThrow<string>('SMTP_HOST'),
            port,
            secure: port === 465 || this.configService.get<string>('SMTP_SECURE') === 'true',
            requireTLS: this.configService.get<string>('SMTP_REQUIRE_TLS') !== 'false',
            ...(user && pass ? { auth: { user, pass } } : {}),
        });
    }


    async sendPasswordReset(email: string, url: string) {
        await this.transporter.sendMail({
            from: this.configService.getOrThrow<string>('SMTP_FROM'),
            to: email,
            subject: 'Reset your NULL ISLAND password',
            text: `Click this link to reset your NULL ISLAND password:\n${url}\n\nThis link expires in one hour and can be used once. If you did not request this, you can ignore this email.`,
        });
    }

    async sendVerification(email: string, url: string) {
        await this.transporter.sendMail({
            from: this.configService.getOrThrow<string>('SMTP_FROM'),
            to: email,
            subject: 'Confirm your NULL ISLAND email',
            text: `Welcome to NULL ISLAND!

                Click this link to confirm your email:
                ${url}

                This link expires in one hour.`,
        });
    }
}
