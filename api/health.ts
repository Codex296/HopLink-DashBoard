import type { VercelRequest, VercelResponse } from '@vercel/node';
import { checkDatabaseHealth } from '../lib/db.js';
import { applyCors, sanitizeErrorForLog, sendJson } from '../lib/http.js';

const ALLOWED_METHODS = ['GET', 'OPTIONS'];

export default async function handler(req: VercelRequest, res: VercelResponse): Promise<void> {
  if (applyCors(req, res, ALLOWED_METHODS)) {
    return;
  }

  if (req.method !== 'GET') {
    res.setHeader('Allow', ALLOWED_METHODS.join(', '));
    sendJson(res, 405, {
      ok: false,
      error: 'Method not allowed',
      code: 'METHOD_NOT_ALLOWED',
    });
    return;
  }

  const timestamp = new Date().toISOString();

  try {
    await checkDatabaseHealth();
    sendJson(res, 200, {
      ok: true,
      status: 'healthy',
      database: 'connected',
      timestamp,
    });
  } catch (err) {
    console.error('[GET /api/health] Database health check failed:', sanitizeErrorForLog(err));
    sendJson(res, 503, {
      ok: false,
      status: 'unhealthy',
      database: 'disconnected',
      error: 'Database unavailable',
      timestamp,
    });
  }
}
