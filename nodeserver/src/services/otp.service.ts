import { env } from '../config/env.js';
import { otpRepository } from '../repositories/otp.repository.js';
import { HttpError } from '../utils/http-error.js';
import { emailService } from './email.service.js';

const OTP_EXPIRY_MINUTES = 10;
const OTP_RESEND_COOLDOWN_SECONDS = 60;
const OTP_MAX_REQUESTS_PER_WINDOW = 5;
const OTP_REQUEST_WINDOW_MINUTES = 15;

const generateOtpCode = () => String(Math.floor(100000 + Math.random() * 900000));
const normalizeEmail = (email: string) => email.trim().toLowerCase();

type OtpRecord = {
  id: string;
  channel: 'email' | 'mobile';
  target: string;
  code: string;
  expires_at: string;
  consumed_at: string | null;
  created_at: string;
};

type OtpRepository = {
  createOtp(input: { channel: 'email'; target: string; code: string; expiresAt: Date }): Promise<OtpRecord>;
  getLatestActiveOtp(input: { channel: 'email'; target: string }): Promise<OtpRecord | null>;
  countRecentRequests(input: { channel: 'email'; target: string; withinMinutes: number }): Promise<number>;
  hasRecentRequest(input: { channel: 'email'; target: string; withinSeconds: number }): Promise<boolean>;
  markConsumed(id: string): Promise<void>;
};

type EmailService = Pick<typeof emailService, 'isConfigured' | 'sendOtpEmail'>;

type OtpEnvironment = {
  NODE_ENV: string;
};

export const buildOtpService = (dependencies: {
  repository: OtpRepository;
  mailer: EmailService;
  environment: OtpEnvironment;
}) => ({
  async sendOtp(input: { channel: 'email'; target: string }) {
    const target = normalizeEmail(input.target);

    const hasRecentRequest = await dependencies.repository.hasRecentRequest({
      channel: input.channel,
      target,
      withinSeconds: OTP_RESEND_COOLDOWN_SECONDS,
    });

    if (hasRecentRequest) {
      throw new HttpError(429, `Please wait ${OTP_RESEND_COOLDOWN_SECONDS} seconds before requesting another OTP`);
    }

    const recentRequestCount = await dependencies.repository.countRecentRequests({
      channel: input.channel,
      target,
      withinMinutes: OTP_REQUEST_WINDOW_MINUTES,
    });

    if (recentRequestCount >= OTP_MAX_REQUESTS_PER_WINDOW) {
      throw new HttpError(429, 'Too many OTP requests. Please try again later');
    }

    const code = generateOtpCode();
    const expiresAt = new Date(Date.now() + OTP_EXPIRY_MINUTES * 60 * 1000);

    const otpRecord = await dependencies.repository.createOtp({
      channel: input.channel,
      target,
      code,
      expiresAt,
    });

    if (dependencies.mailer.isConfigured()) {
      await dependencies.mailer.sendOtpEmail({
        to: target,
        otp: code,
        expiresInMinutes: OTP_EXPIRY_MINUTES,
      });
    } else if (dependencies.environment.NODE_ENV === 'production') {
      throw new Error('SMTP is not configured');
    }

    return {
      sent: true,
      channel: input.channel,
      target,
      expiresAt: otpRecord.expires_at,
      delivery: dependencies.mailer.isConfigured() ? 'email' : 'development-fallback',
      otp: dependencies.environment.NODE_ENV === 'production' ? undefined : code,
    };
  },

  async verifyOtp(input: { channel: 'email'; target: string; otp: string }) {
    const target = normalizeEmail(input.target);
    const otpRecord = await dependencies.repository.getLatestActiveOtp({
      channel: input.channel,
      target,
    });

    if (!otpRecord) {
      return { verified: false, reason: 'OTP not found' };
    }

    if (new Date(otpRecord.expires_at).getTime() < Date.now()) {
      return { verified: false, reason: 'OTP expired' };
    }

    if (otpRecord.code !== input.otp) {
      return { verified: false, reason: 'OTP invalid' };
    }

    await dependencies.repository.markConsumed(otpRecord.id);

    return { verified: true };
  },
});

export const otpService = buildOtpService({
  repository: otpRepository,
  mailer: emailService,
  environment: env,
});
