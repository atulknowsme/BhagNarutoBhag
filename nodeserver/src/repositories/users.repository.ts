import { db } from '../db/client.js';

export const usersRepository = {
  async isUsernameTaken(username: string) {
    const result = await db.query(
      'SELECT 1 FROM users WHERE username = $1 LIMIT 1',
      [username],
    );

    return result.rowCount > 0;
  },
};
