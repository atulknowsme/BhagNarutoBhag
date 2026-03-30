import { db } from '../db/client.js';

type UserRecord = {
  id: string;
  username: string;
  email: string | null;
  mobile_number: string | null;
  verified_channel: 'email' | 'mobile';
  is_verified: boolean;
  created_at: string;
};

export const usersRepository = {
  async isUsernameTaken(username: string) {
    const result = await db.query('SELECT 1 FROM users WHERE LOWER(username) = LOWER($1) LIMIT 1', [username]);
    return (result.rowCount ?? 0) > 0;
  },

  async findByUserId(userId: string) {
    const result = await db.query<UserRecord>(
      `SELECT id, username, email, mobile_number, verified_channel, is_verified, created_at
       FROM users
       WHERE id = $1
       LIMIT 1`,
      [userId],
    );

    return result.rows[0] ?? null;
  },

  async findByContact(channel: 'email' | 'mobile', target: string) {
    const column = channel === 'email' ? 'email' : 'mobile_number';
    const result = await db.query<UserRecord>(
      `SELECT id, username, email, mobile_number, verified_channel, is_verified, created_at
       FROM users
       WHERE ${column} = $1
       LIMIT 1`,
      [target],
    );

    return result.rows[0] ?? null;
  },

  async upsertVerifiedUser(input: {
    username: string;
    channel: 'email' | 'mobile';
    target: string;
  }) {
    const { username, channel, target } = input;
    const email = channel === 'email' ? target : null;
    const mobileNumber = channel === 'mobile' ? target : null;

    const result = await db.query<UserRecord>(
      `INSERT INTO users (username, email, mobile_number, verified_channel, is_verified)
       VALUES ($1, $2, $3, $4, TRUE)
       ON CONFLICT (${channel === 'email' ? 'email' : 'mobile_number'}) DO UPDATE
       SET username = EXCLUDED.username,
           verified_channel = EXCLUDED.verified_channel,
           is_verified = TRUE,
           updated_at = NOW()
       RETURNING id, username, email, mobile_number, verified_channel, is_verified, created_at`,
      [username, email, mobileNumber, channel],
    );

    return result.rows[0];
  },
};
