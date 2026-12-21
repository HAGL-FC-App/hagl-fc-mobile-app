import {
  Injectable,
  Logger,
  ServiceUnavailableException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import nodemailer from 'nodemailer';

interface SmtpSettings {
  host: string;
  port: number;
  secure: boolean;
  from: string;
  resetUrl: string;
  auth?: { user: string; pass: string };
}

@Injectable()
export class MailerService {
  private readonly logger = new Logger(MailerService.name);

  constructor(private readonly configService: ConfigService) {}

  buildPasswordResetLink(token: string): string {
    const settings = this.getSmtpSettings();
    try {
      const resetUrl = new URL(settings.resetUrl);
      if (resetUrl.protocol !== 'https:' && resetUrl.protocol !== 'http:') {
        throw new Error('Unsupported password reset URL protocol.');
      }
      resetUrl.searchParams.set('token', token);
      return resetUrl.toString();
    } catch {
      throw new ServiceUnavailableException(
        'Password reset URL is not configured correctly.',
      );
    }
  }

  async sendPasswordResetEmail(to: string, resetLink: string): Promise<void> {
    const settings = this.getSmtpSettings();
    const transporter = nodemailer.createTransport({
      host: settings.host,
      port: settings.port,
      secure: settings.secure,
      ...(settings.auth ? { auth: settings.auth } : {}),
    });

    try {
      await transporter.sendMail({
        from: settings.from,
        to,
        subject: 'Reset your HAGL FC account password',
        text: `Use this link to reset your password. It expires in 15 minutes:\n\n${resetLink}`,
      });
    } catch (error) {
      this.logger.error(
        'Password reset email delivery failed.',
        error instanceof Error ? error.stack : String(error),
      );
      throw new ServiceUnavailableException(
        'Password reset email could not be sent.',
      );
    }
  }

  private getSmtpSettings(): SmtpSettings {
    const host = this.configService.get<string>('SMTP_HOST')?.trim();
    const portValue = this.configService.get<string>('SMTP_PORT');
    const from = this.configService.get<string>('SMTP_FROM')?.trim();
    const resetUrl = this.configService.get<string>('PASSWORD_RESET_URL')?.trim();
    const port = Number(portValue);

    if (!host || !from || !resetUrl || !Number.isInteger(port) || port < 1) {
      throw new ServiceUnavailableException(
        'Password reset email is not configured.',
      );
    }

    const username = this.configService.get<string>('SMTP_USER')?.trim();
    const password = this.configService.get<string>('SMTP_PASSWORD');
    if (Boolean(username) !== Boolean(password)) {
      throw new ServiceUnavailableException(
        'SMTP username and password must both be configured.',
      );
    }
    const auth =
      username && password ? { user: username, pass: password } : undefined;

    return {
      host,
      port,
      secure: this.configService.get<string>('SMTP_SECURE') === 'true',
      from,
      resetUrl,
      ...(auth ? { auth } : {}),
    };
  }
}
