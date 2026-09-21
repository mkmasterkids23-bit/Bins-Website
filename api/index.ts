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
  const app = await getApp();
  return app(req, res);
}

export const config = {
  api: {
    bodyParser: false,
  },
};
