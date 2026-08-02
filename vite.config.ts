import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';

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

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');

  return {
    plugins: [
      react(),
      {
        name: 'api-chat-dev-server',
        configureServer(server) {
          server.middlewares.use('/api/chat', async (req, res, next) => {
            if (req.method !== 'POST') return next();

            let body = '';
            req.on('data', (chunk) => {
              body += chunk;
            });

            req.on('end', async () => {
              try {
                const parsed = JSON.parse(body || '{}');
                const n8nWebhookUrl =
                  env.N8N_WEBHOOK_URL || 'https://sachal2508.app.n8n.cloud/webhook-test/chat';

                console.log('\n--- Sending Payload to n8n ---');
                console.log('URL:', n8nWebhookUrl);
                console.log('User Message:', parsed.message);

                const payload = {
                  message: parsed.message || '',
                  user_id: parsed.user_id || 'anonymous',
                  session_id: parsed.session_id || 'default_session',
                  history: parsed.history || [],
                  timestamp: new Date().toISOString(),
                };

                const n8nRes = await fetch(n8nWebhookUrl, {
                  method: 'POST',
                  headers: { 'Content-Type': 'application/json' },
                  body: JSON.stringify(payload),
                });

                const textRes = await n8nRes.text();
                console.log('--- Received Response from n8n ---');
                console.log('Status Code:', n8nRes.status);
                console.log('Raw Body:', textRes || '(EMPTY RESPONSE)');

                let data: any = {};
                if (textRes.trim()) {
                  try {
                    data = JSON.parse(textRes);
                  } catch (e) {
                    data = { reply: textRes };
                  }
                } else {
                  data = { reply: 'No text returned by n8n workflow.' };
                }

                if (!n8nRes.ok) {
                  res.statusCode = n8nRes.status;
                  res.setHeader('Content-Type', 'application/json');
                  res.end(
                    JSON.stringify({
                      error: `n8n webhook returned status ${n8nRes.status}: ${
                        data.message || data.reply || 'Webhook error'
                      }`,
                    })
                  );
                  return;
                }

                const replyText = extractReplyText(data);
                const toolAction = extractToolAction(data);

                console.log('Extracted Reply Text:', replyText);

                res.statusCode = 200;
                res.setHeader('Content-Type', 'application/json');
                res.end(JSON.stringify({ reply: replyText, toolAction }));
              } catch (err: any) {
                console.error('Proxy Error:', err);
                res.statusCode = 500;
                res.setHeader('Content-Type', 'application/json');
                res.end(JSON.stringify({ error: err.message || 'Server error' }));
              }
            });
          });
        },
      },
    ],
    server: {
      port: 3000,
    },
  };
});
