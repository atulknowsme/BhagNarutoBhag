import { otpRepository } from '../repositories/otp.repository.js';

const OTP_EXPIRY_MINUTES = 10;

const generateOtpCode = () => String(Math.floor(100000 + Math.random() * 900000));

export const otpService = {
  async sendOtp(input: { channel: 'email' | 'mobile'; target: string }) {
    const code = generateOtpCode();
    const expiresAt = new Date(Date.now() + OTP_EXPIRY_MINUTES * 60 * 1000);

    const otpRecord = await otpRepository.createOtp({
      channel: input.channel,
      target: input.target,
      code,
      expiresAt,
    });

    return {
      sent: true,
      channel: input.channel,
      target: input.target,
      expiresAt: otpRecord.expires_at,
      otp: process.env.NODE_ENV === 'production' ? undefined : code,
    };
  },

  async verifyOtp(input: { channel: 'email' | 'mobile'; target: string; otp: string }) {
    const otpRecord = await otpRepository.getLatestActiveOtp({
      channel: input.channel,
      target: input.target,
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

    await otpRepository.markConsumed(otpRecord.id);

    return { verified: true };
  },
};
