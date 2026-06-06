export declare class MailService {
    private readonly logger;
    sendOtpEmail(to: string, purpose: 'Registration' | 'Password Reset'): Promise<void>;
}
