import type { VercelRequest, VercelResponse } from '@vercel/node';
import { applyCors, parseJsonBody, sanitizeErrorForLog, sendJson } from '../lib/http.js';
import { insertSosAlert, listSosAlerts } from '../lib/sos-repository.js';
import { getSosQuerySchema, sosPacketSchema } from '../lib/validation.js';

const ALLOWED_METHODS = ['GET', 'POST', 'OPTIONS'];

export default async function handler(req: VercelRequest, res: VercelResponse): Promise<void> {
  if (applyCors(req, res, ALLOWED_METHODS)) {
    return;
  }

  if (req.method === 'POST') {
    await handlePostSos(req, res);
    return;
  }

  if (req.method === 'GET') {
    await handleGetSos(req, res);
    return;
  }

  res.setHeader('Allow', ALLOWED_METHODS.join(', '));
  sendJson(res, 405, {
    ok: false,
    error: 'Method not allowed',
    code: 'METHOD_NOT_ALLOWED',
  });
}

async function handlePostSos(req: VercelRequest, res: VercelResponse): Promise<void> {
  const bodyResult = parseJsonBody(req);
  if (!bodyResult.ok) {
    sendJson(res, bodyResult.status, {
      ok: false,
      error: bodyResult.error,
      code: bodyResult.code,
    });
    return;
  }

  const parsed = sosPacketSchema.safeParse(bodyResult.data);
  if (!parsed.success) {
    sendJson(res, 400, {
      ok: false,
      error: 'Validation failed',
      code: 'VALIDATION_ERROR',
      details: parsed.error.issues.map((issue) => ({
        field: issue.path.join('.') || 'body',
        message: issue.message,
      })),
    });
    return;
  }

  try {
    await insertSosAlert(parsed.data);
    sendJson(res, 200, {
      ok: true,
      packetId: parsed.data.packetId,
    });
  } catch (err) {
    console.error('[POST /api/sos] Database error:', sanitizeErrorForLog(err));
    sendJson(res, 503, {
      ok: false,
      error: 'Service temporarily unavailable',
      code: 'DATABASE_ERROR',
    });
  }
}

async function handleGetSos(req: VercelRequest, res: VercelResponse): Promise<void> {
  const queryParsed = getSosQuerySchema.safeParse({
    limit: Array.isArray(req.query?.limit) ? req.query.limit[0] : req.query?.limit,
    offset: Array.isArray(req.query?.offset) ? req.query.offset[0] : req.query?.offset,
  });

  if (!queryParsed.success) {
    sendJson(res, 400, {
      ok: false,
      error: 'Invalid query parameters',
      code: 'INVALID_QUERY',
      details: queryParsed.error.issues.map((issue) => ({
        field: issue.path.join('.') || 'query',
        message: issue.message,
      })),
    });
    return;
  }

  try {
    const alerts = await listSosAlerts(queryParsed.data);
    sendJson(res, 200, { alerts });
  } catch (err) {
    console.error('[GET /api/sos] Database error:', sanitizeErrorForLog(err));
    sendJson(res, 503, {
      ok: false,
      error: 'Service temporarily unavailable',
      code: 'DATABASE_ERROR',
    });
  }
}
