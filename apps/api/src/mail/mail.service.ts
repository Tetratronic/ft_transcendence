import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import nodemailer from 'nodemailer';
import type { Transporter } from 'nodemailer';

@Injectable()
export class MailService {
    private readonly transporter: Transporter;

    constructor(private readonly configService: ConfigService) {
        this.transporter = nodemailer.createTransport({
            host: this.configService.getOrThrow<string>('SMTP_HOST'),
            port: Number(this.configService.getOrThrow<string>('SMTP_PORT')),
            secure: false,
            // requireTLS: true,
            // auth: {
            //     user: this.configService.getOrThrow<string>('SMTP_USER'),
            //     pass: this.configService.getOrThrow<string>('SMTP_PASSWORD'),
            // }
        });
    }


    async sendVerification(email: string, url: string) {
        await this.transporter.sendMail({
            from: this.configService.getOrThrow<string>('MAIL_FROM'),
            to: email,
            subject: 'Confirm your NULL ISLAND email',
            text: `Welcome to NULL ISLAND!

                Click this link to confirm your email:
                ${url}

                This link expires in one hour.`,
        });
    }
}
