import { db } from './client.js';
import { schemaSql } from './schema.js';

export const runMigrations = async () => {
  await db.query(schemaSql);
};
