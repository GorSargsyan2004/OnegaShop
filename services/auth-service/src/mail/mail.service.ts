import { Injectable, Logger } from '@nestjs/common';

@Injectable()
export class MailService {
  private readonly logger = new Logger(MailService.name);

  async sendOtpEmail(to: string, purpose: 'Registration' | 'Password Reset'): Promise<void> {
    // In a real application, this would integrate with an SMTP server or service like SendGrid, AWS SES, etc.
    // We intentionally DO NOT log the OTP plaintext. The user retrieves it via Redis CLI for testing.
    this.logger.log(`[MOCK] Sending ${purpose} OTP to ${to} (Code masked for security)`);
    
    // Simulate network delay
    await new Promise(resolve => setTimeout(resolve, 500));
  }
}
