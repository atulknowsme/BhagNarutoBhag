import { Pool } from 'pg';

import { databaseConfig } from '../config/database.js';

export const db = new Pool({
  connectionString: databaseConfig.connectionString,
});
