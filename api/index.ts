import type { VercelRequest, VercelResponse } from '@vercel/node';
import { createApp } from '../server.js';

let appPromise: ReturnType<typeof createApp> | null = null;

function getApp() {
  if (!appPromise) {
    appPromise = createApp();
  }
  return appPromise;
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  try {
    const app = await getApp();
    return app(req, res);
  } catch (err: any) {
    console.error('Vercel handler error:', err);
    res.status(500).json({ error: err.message || 'Internal server error' });
  }
}

export const config = {
  api: {
    bodyParser: false,
  },
};
