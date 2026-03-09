import type { Express } from 'express';
import {
  FormioCommunityEditionAPIv5Client,
  getBaseUrl,
  verifyFormioAuth,
} from './formio-v5-client.js';
import { FORMIO_PROXY_PATH } from './formio-proxy-routes.js';

function apiErrorMessage(err: unknown, fallback: string): string {
  if (err instanceof Error && err.message) return err.message;
  if (typeof err === 'string') return err;
  const o = err as { response?: { data?: unknown }; data?: { message?: string }; message?: string };
  if (o?.response?.data != null) {
    const d = o.response.data as { message?: string; error?: string };
    if (typeof d?.message === 'string') return d.message;
    if (typeof d?.error === 'string') return d.error;
  }
  if (typeof o?.data?.message === 'string') return o.data.message;
  if (typeof o?.message === 'string') return o.message;
  try {
    const s = String(err);
    if (s && s !== '[object Object]') return s;
  } catch {
    // ignore
  }
  return fallback;
}

export function registerApiRoutes(app: Express): void {
  app.get('/api/formio-auth-check', async (_req, res) => {
    res.json(await verifyFormioAuth());
  });

  app.post('/api/login', async (req, res) => {
    try {
      const { email, password } = req.body ?? {};
      if (!email || typeof email !== 'string' || !password || typeof password !== 'string') {
        res.status(400).json({ error: 'Email and password are required' });
        return;
      }
      const baseUrl = getBaseUrl();
      const token = await FormioCommunityEditionAPIv5Client.loginWithCredentials(baseUrl, email, password);
      res.json({ token });
    } catch (err) {
      const message = apiErrorMessage(err, 'Invalid email or password');
      res.status(401).json({ error: message });
    }
  });

  app.get('/api/config', (_req, res) => {
    const baseUrl = process.env.FORMIO_BASE_URL || 'http://localhost:3331';
    const port = process.env.PORT || '3333';
    res.json({
      formioBaseUrl: `http://localhost:${port}${FORMIO_PROXY_PATH}`,
      formioServerUrl: baseUrl,
    });
  });
}
