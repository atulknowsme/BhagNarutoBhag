import { db } from '../db/client.js';

type ProfileRow = {
  user_id: string;
  display_name: string;
  avatar_url: string | null;
  coins: number;
  gems: number;
};

export const profilesRepository = {
  async createProfileAndWallet(userId: string, displayName: string) {
    await db.query(
      `INSERT INTO profiles (user_id, display_name)
       VALUES ($1, $2)
       ON CONFLICT (user_id) DO UPDATE
       SET display_name = EXCLUDED.display_name,
           updated_at = NOW()`,
      [userId, displayName],
    );

    await db.query(
      `INSERT INTO wallets (user_id, coins, gems)
       VALUES ($1, 0, 0)
       ON CONFLICT (user_id) DO NOTHING`,
      [userId],
    );
  },

  async getByUserId(userId: string) {
    const result = await db.query<ProfileRow>(
      `SELECT p.user_id, p.display_name, p.avatar_url, w.coins, w.gems
       FROM profiles p
       INNER JOIN wallets w ON w.user_id = p.user_id
       WHERE p.user_id = $1
       LIMIT 1`,
      [userId],
    );

    return result.rows[0] ?? null;
  },
};
