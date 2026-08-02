import { Pool } from 'pg';

const connectionString =
  process.env.DATABASE_URL ||
  `postgres://${process.env.DATABASE_USER || 'koyeb-adm'}:${encodeURIComponent(
    process.env.DATABASE_PASSWORD || 'npg_5WY2ayZNwJmR'
  )}@${process.env.DATABASE_HOST || 'ep-fancy-glitter-ao2xx52w.c-2.ap-southeast-1.pg.koyeb.app'}:${
    process.env.DATABASE_PORT || '5432'
  }/${process.env.DATABASE_NAME || 'koyebdb'}?sslmode=require`;

export const pool = new Pool({
  connectionString,
  ssl: {
    rejectUnauthorized: false,
  },
  max: 10,
  idleTimeoutMillis: 30000,
  connectionTimeoutMillis: 5000,
});

let dbInitialized = false;

export async function initDb() {
  if (dbInitialized) return;

  const client = await pool.connect();
  try {
    // 1. Create messages table
    await client.query(`
      CREATE TABLE IF NOT EXISTS messages (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        user_id VARCHAR(255) NOT NULL,
        role VARCHAR(50) NOT NULL,
        content TEXT NOT NULL,
        metadata JSONB DEFAULT '{}'::jsonb,
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      );
    `);

    // 2. Create users table for auth
    await client.query(`
      CREATE TABLE IF NOT EXISTS users (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        email VARCHAR(255) UNIQUE NOT NULL,
        password_hash VARCHAR(255) NOT NULL,
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      );
    `);

    // 3. Create index for fast message history retrieval
    await client.query(`
      CREATE INDEX IF NOT EXISTS idx_koyeb_messages_user_created 
      ON messages (user_id, created_at ASC);
    `);

    dbInitialized = true;
  } catch (err) {
    console.error('Koyeb DB Initialization Error:', err);
  } finally {
    client.release();
  }
}
