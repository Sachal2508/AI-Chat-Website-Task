interface ChatRequestBody {
  message: string;
  user_id: string;
  session_id: string;
  history?: Array<{ role: string; content: string }>;
}

const rateLimitMap = new Map<string, number>();
const RATE_LIMIT_WINDOW_MS = 2000;

function extractReplyText(data: any): string {
  if (!data) return '';
  if (typeof data === 'string') return data;

  const item = Array.isArray(data) ? data[0] : data;
  if (!item) return '';

  const target = item.json ? item.json : item;
  if (typeof target === 'string') return target;

  if (target.reply && typeof target.reply === 'string') return target.reply;
  if (target.output && typeof target.output === 'string') return target.output;
  if (target.text && typeof target.text === 'string') return target.text;
  if (target.response && typeof target.response === 'string') return target.response;
  if (target.message && typeof target.message === 'string') return target.message;

  if (target.output && typeof target.output === 'object') {
    return target.output.text || target.output.content || JSON.stringify(target.output);
  }

  return typeof target === 'object' ? JSON.stringify(target) : String(target);
}

function extractToolAction(data: any): any {
  if (!data) return null;
  const item = Array.isArray(data) ? data[0] : data;
  if (!item) return null;
  const target = item.json ? item.json : item;

  const rawTool = target.toolAction || target.tool_action || null;
  return rawTool && (rawTool.title || rawTool.type) ? rawTool : null;
}

export default async function handler(req: any, res: any) {
  // CORS Headers
  res.setHeader('Access-Control-Allow-Credentials', 'true');
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET,OPTIONS,PATCH,DELETE,POST,PUT');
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
    const { message, user_id, session_id, history = [] } = (req.body || {}) as ChatRequestBody;

    if (!message || typeof message !== 'string') {
      return res.status(400).json({ error: 'Message content is required.' });
    }

    // 1. Rate Limiting Check (per user_id or IP)
    const clientIdentifier = user_id || (req.headers && req.headers['x-forwarded-for']) || 'anonymous';
    const now = Date.now();
    const lastRequestTime = rateLimitMap.get(clientIdentifier) || 0;

    if (now - lastRequestTime < RATE_LIMIT_WINDOW_MS) {
      return res.status(429).json({
        error: 'Slow down! Please wait 2 seconds between messages to protect quota.',
      });
    }
    rateLimitMap.set(clientIdentifier, now);

    if (rateLimitMap.size > 1000) {
      for (const [key, timestamp] of rateLimitMap.entries()) {
        if (now - timestamp > 60000) rateLimitMap.delete(key);
      }
    }

    const n8nWebhookUrl = process.env.N8N_WEBHOOK_URL || 'https://sachal2508.app.n8n.cloud/webhook/chat';

    // 2. Webhook Forwarding with Timeout + 1 Retry
    const payload = {
      message,
      user_id: user_id || 'anonymous',
      session_id: session_id || 'default_session',
      history,
      timestamp: new Date().toISOString(),
    };

    let response: Response | null = null;
    let attempts = 0;
    const maxAttempts = 2;

    while (attempts < maxAttempts) {
      attempts++;
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 15000);

      try {
        response = await fetch(n8nWebhookUrl, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify(payload),
          signal: controller.signal,
        });
        clearTimeout(timeoutId);

        if (response.ok) {
          break;
        }
      } catch (fetchErr: any) {
        clearTimeout(timeoutId);
        if (attempts >= maxAttempts) {
          throw new Error(
            fetchErr.name === 'AbortError'
              ? 'Request to n8n webhook timed out after 15 seconds.'
              : `Network connection failed: ${fetchErr.message}`
          );
        }
        await new Promise((resolve) => setTimeout(resolve, 1000));
      }
    }

    if (!response || !response.ok) {
      const errorText = response ? await response.text() : 'No response received';
      return res.status(response?.status || 502).json({
        error: `n8n webhook returned status ${response?.status || 502}: ${errorText.substring(0, 150)}`,
      });
    }

    const rawText = await response.text();
    let data: any = {};

    if (rawText.trim()) {
      try {
        data = JSON.parse(rawText);
      } catch (e) {
        data = { reply: rawText };
      }
    } else {
      data = { reply: 'Workflow executed successfully.' };
    }

    const replyText = extractReplyText(data);
    const toolAction = extractToolAction(data);

    return res.status(200).json({
      reply: replyText,
      toolAction,
    });
  } catch (err: any) {
    console.error('API /chat Error:', err);
    return res.status(500).json({
      error: err.message || 'An unexpected server error occurred.',
    });
  }
}
