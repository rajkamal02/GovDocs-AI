import { Injectable } from '@nestjs/common';
import * as nodemailer from 'nodemailer';
import { config } from './config';

@Injectable()
export class MailService {
  private readonly transporter: nodemailer.Transporter | null;

  constructor() {
    const smtp = config.smtp;
    const complete = Boolean(
      smtp.host && smtp.port > 0 && smtp.from &&
      smtp.user && smtp.password
    );

    this.transporter = complete
      ? nodemailer.createTransport({
          host: smtp.host,
          port: smtp.port,
          secure: smtp.secure,
          auth: { user: smtp.user, pass: smtp.password },
          connectionTimeout: 10000,
          greetingTimeout: 10000,
          socketTimeout: 15000,
        })
      : null;
  }

  get isConfigured(): boolean {
    return this.transporter !== null;
  }

  async sendVerification(email: string, token: string): Promise<boolean> {
    if (!this.transporter) return false;

    const url = `${config.frontendUrl}/verify-email?token=${encodeURIComponent(token)}`;

    await this.transporter.sendMail({
      from: config.smtp.from,
      to: email,
      subject: 'Verify your GovDocs AI email',
      text: `Verify your email address by opening this link:\n\n${url}\n\nThis link expires in 24 hours. If you did not create this account, ignore this email.`,
      html: `<p>Verify your email address to activate your GovDocs AI account.</p><p><a href="${url}">Verify email address</a></p><p>This link expires in 24 hours. If you did not create this account, ignore this email.</p>`,
    });

    return true;
  }

  async sendPasswordReset(email: string, token: string): Promise<boolean> {
    if (!this.transporter) return false;

    const url = `${config.frontendUrl}/reset-password?token=${encodeURIComponent(token)}`;

    await this.transporter.sendMail({
      from: config.smtp.from,
      to: email,
      subject: 'Reset your GovDocs AI password',
      text: `Reset your password using this link:\n\n${url}\n\nThis link expires in 30 minutes. If you did not request a password reset, ignore this email.`,
      html: `<p>A password reset was requested for your GovDocs AI account.</p><p><a href="${url}">Reset password</a></p><p>This link expires in 30 minutes. If you did not request this, ignore this email.</p>`,
    });

    return true;
  }
}