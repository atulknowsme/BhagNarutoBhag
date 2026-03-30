import nodemailer from 'nodemailer';

import { env } from '../config/env.js';

const hasSmtpConfig = () =>
  Boolean(env.SMTP_HOST && env.SMTP_PORT && env.SMTP_USER && env.SMTP_PASS && env.SMTP_FROM);

const transporter = hasSmtpConfig()
  ? nodemailer.createTransport({
      host: env.SMTP_HOST,
      port: env.SMTP_PORT,
      secure: env.SMTP_SECURE ?? false,
      auth: {
        user: env.SMTP_USER,
        pass: env.SMTP_PASS,
      },
    })
  : null;

export const emailService = {
  isConfigured() {
    return transporter !== null;
  },

  async sendOtpEmail(input: { to: string; otp: string; expiresInMinutes: number }) {
    if (!transporter || !env.SMTP_FROM) {
      throw new Error('SMTP is not configured');
    }

    await transporter.sendMail({
      from: env.SMTP_FROM,
      to: input.to,
      subject: 'Your BhagNarutoBhag OTP Code',
      text: `Your OTP is ${input.otp}. It expires in ${input.expiresInMinutes} minutes.`,
      html: `
        <div style="font-family: Arial, sans-serif; line-height: 1.5; color: #111827;">
          <h2>BhagNarutoBhag Login OTP</h2>
          <p>Your one-time password is:</p>
          <p style="font-size: 28px; font-weight: 700; letter-spacing: 4px;">${input.otp}</p>
          <p>This code expires in ${input.expiresInMinutes} minutes.</p>
        </div>
      `,
    });
  },
};
