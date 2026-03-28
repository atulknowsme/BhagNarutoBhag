import { db } from '../db/client.js';

type OtpRecord = {
  id: string;
  channel: 'email' | 'mobile';
  target: string;
  code: string;
  expires_at: string;
  consumed_at: string | null;
  created_at: string;
};

export const otpRepository = {
  async createOtp(input: {
    channel: 'email' | 'mobile';
    target: string;
    code: string;
    expiresAt: Date;
  }) {
    const result = await db.query<OtpRecord>(
      `INSERT INTO otp_codes (channel, target, code, expires_at)
       VALUES ($1, $2, $3, $4)
       RETURNING id, channel, target, code, expires_at, consumed_at, created_at`,
      [input.channel, input.target, input.code, input.expiresAt],
    );

    return result.rows[0];
  },

  async getLatestActiveOtp(input: { channel: 'email' | 'mobile'; target: string }) {
    const result = await db.query<OtpRecord>(
      `SELECT id, channel, target, code, expires_at, consumed_at, created_at
       FROM otp_codes
       WHERE channel = $1
         AND target = $2
         AND consumed_at IS NULL
       ORDER BY created_at DESC
       LIMIT 1`,
      [input.channel, input.target],
    );

    return result.rows[0] ?? null;
  },

  async markConsumed(id: string) {
    await db.query(
      `UPDATE otp_codes
       SET consumed_at = NOW()
       WHERE id = $1`,
      [id],
    );
  },
};
