import { Injectable, Logger, InternalServerErrorException } from '@nestjs/common';
import * as nodemailer from 'nodemailer';

@Injectable()
export class MailService {
  private readonly logger = new Logger(MailService.name);
  private transporter: nodemailer.Transporter;

  private async getTransporter(): Promise<nodemailer.Transporter> {
    if (this.transporter) return this.transporter;

    if (process.env.SMTP_USER && process.env.SMTP_PASS) {
      this.transporter = nodemailer.createTransport({
        host: process.env.SMTP_HOST || 'smtp.ethereal.email',
        port: parseInt(process.env.SMTP_PORT || '587', 10),
        secure: process.env.SMTP_SECURE === 'true',
        auth: {
          user: process.env.SMTP_USER,
          pass: process.env.SMTP_PASS,
        },
      });
    } else {
      this.logger.warn('No SMTP credentials provided. Generating Ethereal test account...');
      const testAccount = await nodemailer.createTestAccount();
      this.transporter = nodemailer.createTransport({
        host: 'smtp.ethereal.email',
        port: 587,
        secure: false,
        auth: {
          user: testAccount.user,
          pass: testAccount.pass,
        },
      });
      this.logger.log(`Ethereal test account created: ${testAccount.user}`);
    }

    return this.transporter;
  }

  async sendOtpEmail(to: string, purpose: 'Registration' | 'Password Reset', code: string): Promise<void> {
    const transporter = await this.getTransporter();

    const mailOptions = {
      from: `"OnegaShop Support" <${process.env.SMTP_USER || 'noreply@onegashop.com'}>`,
      to,
      subject: `${purpose} - Your OTP Code`,
      text: `Your One-Time Password for ${purpose} is: ${code}. It expires in 5 minutes.`,
      html: `
        <div style="font-family: Arial, sans-serif; padding: 20px; text-align: center;">
          <h2 style="color: #ff7e67;">OnegaShop</h2>
          <p>Your One-Time Password for <strong>${purpose}</strong> is:</p>
          <h1 style="font-size: 32px; letter-spacing: 4px; color: #333;">${code}</h1>
          <p style="color: #666; font-size: 14px;">This code expires in 5 minutes.</p>
        </div>
      `,
    };

    try {
      const info = await transporter.sendMail(mailOptions);
      this.logger.log(`OTP sent to ${to} for ${purpose}. Message ID: ${info.messageId}`);

      const previewUrl = nodemailer.getTestMessageUrl(info);
      if (previewUrl) {
        this.logger.log(`Ethereal Preview URL: ${previewUrl}`);
      }
    } catch (error) {
      this.logger.error(`Failed to send OTP to ${to}`, error);
      throw new InternalServerErrorException('Failed to send verification email');
    }
  }
}
