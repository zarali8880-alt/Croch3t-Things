import type { IncomingMessage, ServerResponse } from 'node:http';
import app, { ensureServerReady } from '../server/index.js';

export default async function handler(req: IncomingMessage, res: ServerResponse) {
  await ensureServerReady();
  return app(req as Parameters<typeof app>[0], res as Parameters<typeof app>[1]);
}
