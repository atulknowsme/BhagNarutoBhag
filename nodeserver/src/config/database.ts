import { env } from './env.js';

export const databaseConfig = {
  connectionString: env.DATABASE_URL,
};
