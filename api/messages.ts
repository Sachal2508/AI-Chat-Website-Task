import { pool, initDb } from './db';

export default async function handler(req: any, res: any) {
  // CORS Headers
  res.setHeader('Access-Control-Allow-Credentials', 'true');
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET,OPTIONS,POST,DELETE');
  res.setHeader(
    'Access-Control-Allow-Headers',
    'X-CSRF-Token, X-Requested-With, Accept, Accept-Version, Content-Length, Content-MD5, Content-Type, Date, X-Api-Version'
  );

  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  try {
    await initDb();

    if (req.method === 'GET') {
      const { user_id } = req.query || {};
      if (!user_id || typeof user_id !== 'string') {
        return res.status(400).json({ error: 'user_id query parameter is required' });
      }

      const result = await pool.query(
        'SELECT id, user_id, role, content, metadata, created_at FROM messages WHERE user_id = $1 ORDER BY created_at ASC',
        [user_id]
      );

      return res.status(200).json(result.rows);
    }

    if (req.method === 'POST') {
      const { user_id, role, content, metadata = {} } = req.body || {};

      if (!user_id || !role || !content) {
        return res.status(400).json({ error: 'user_id, role, and content are required' });
      }

      const result = await pool.query(
        `INSERT INTO messages (user_id, role, content, metadata) 
         VALUES ($1, $2, $3, $4) 
         RETURNING id, user_id, role, content, metadata, created_at`,
        [user_id, role, content, JSON.stringify(metadata)]
      );

      return res.status(201).json(result.rows[0]);
    }

    if (req.method === 'DELETE') {
      const { user_id } = req.query || {};
      if (!user_id || typeof user_id !== 'string') {
        return res.status(400).json({ error: 'user_id query parameter is required' });
      }

      await pool.query('DELETE FROM messages WHERE user_id = $1', [user_id]);
      return res.status(200).json({ success: true });
    }

    return res.status(405).json({ error: 'Method Not Allowed' });
  } catch (err: any) {
    console.error('API /messages Error:', err);
    return res.status(500).json({ error: err.message || 'Internal Server Error' });
  }
}
