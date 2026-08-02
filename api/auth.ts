import { pool, initDb } from './db';
import crypto from 'crypto';

function hashPassword(password: string): string {
  return crypto.createHash('sha256').update(password).digest('hex');
}

export default async function handler(req: any, res: any) {
  // CORS Headers
  res.setHeader('Access-Control-Allow-Credentials', 'true');
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET,OPTIONS,POST');
  res.setHeader(
    'Access-Control-Allow-Headers',
    'X-CSRF-Token, X-Requested-With, Accept, Accept-Version, Content-Length, Content-MD5, Content-Type, Date, X-Api-Version'
  );

  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method Not Allowed' });
  }

  try {
    await initDb();
    const { action, email, password } = req.body || {};

    if (!email || !password) {
      return res.status(400).json({ error: 'Email and password are required.' });
    }

    const cleanEmail = email.trim().toLowerCase();
    const hashedPassword = hashPassword(password);

    if (action === 'signup') {
      const existing = await pool.query('SELECT id FROM users WHERE email = $1', [cleanEmail]);
      if (existing.rows.length > 0) {
        return res.status(400).json({ error: 'User with this email already exists.' });
      }

      const result = await pool.query(
        'INSERT INTO users (email, password_hash) VALUES ($1, $2) RETURNING id, email, created_at',
        [cleanEmail, hashedPassword]
      );

      const user = result.rows[0];
      return res.status(201).json({ user, message: 'Account created successfully!' });
    }

    if (action === 'signin') {
      const result = await pool.query(
        'SELECT id, email, password_hash, created_at FROM users WHERE email = $1',
        [cleanEmail]
      );

      if (result.rows.length === 0 || result.rows[0].password_hash !== hashedPassword) {
        return res.status(401).json({ error: 'Invalid email or password.' });
      }

      const user = {
        id: result.rows[0].id,
        email: result.rows[0].email,
        created_at: result.rows[0].created_at,
      };

      return res.status(200).json({ user });
    }

    return res.status(400).json({ error: 'Invalid action parameter' });
  } catch (err: any) {
    console.error('API /auth Error:', err);
    return res.status(500).json({ error: err.message || 'Internal Server Error' });
  }
}
