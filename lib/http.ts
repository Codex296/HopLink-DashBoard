import type { VercelRequest, VercelResponse } from '@vercel/node';
import { MAX_REQUEST_BODY_BYTES } from './validation.js';

export type JsonBodyResult =
  | { ok: true; data: unknown }
  | { ok: false; status: number; code: string; error: string };

/**
 * Redacts database connection strings or embedded credentials from log messages.
 */
export function sanitizeErrorForLog(err: unknown): string {
  const raw = err instanceof Error ? err.message : 'Unknown error';
  return raw.replace(/postgres(?:ql)?:\/\/[^\s]+/gi, 'postgresql://[REDACTED]');
}

/**
 * Sends a structured JSON response with standard security headers.
 */
export function sendJson(res: VercelResponse, status: number, payload: unknown): void {
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Cache-Control', 'no-store, max-age=0');
  res.status(status).json(payload);
}

/**
 * Applies CORS headers only when CORS_ORIGIN is explicitly configured.
 * Same-origin Vercel deployments do not require CORS headers.
 */
export function applyCors(
  req: VercelRequest,
  res: VercelResponse,
  allowedMethods: string[]
): boolean {
  const configuredOrigin = process.env.CORS_ORIGIN?.trim();
  if (configuredOrigin) {
    res.setHeader('Access-Control-Allow-Origin', configuredOrigin);
    res.setHeader('Vary', 'Origin');
    res.setHeader('Access-Control-Allow-Methods', allowedMethods.join(', '));
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  }

  if (req.method === 'OPTIONS') {
    res.status(204).end();
    return true;
  }

  return false;
}

/**
 * Validates request size and parses JSON body safely.
 */
export function parseJsonBody(req: VercelRequest): JsonBodyResult {
  const contentLengthHeader = req.headers['content-length'];
  if (contentLengthHeader) {
    const contentLength = Number(Array.isArray(contentLengthHeader) ? contentLengthHeader[0] : contentLengthHeader);
    if (Number.isFinite(contentLength) && contentLength > MAX_REQUEST_BODY_BYTES) {
      return {
        ok: false,
        status: 413,
        code: 'PAYLOAD_TOO_LARGE',
        error: `Request body exceeds maximum allowed size of ${MAX_REQUEST_BODY_BYTES} bytes`,
      };
    }
  }

  const rawBody: unknown = req.body;

  if (rawBody === undefined || rawBody === null || rawBody === '') {
    return {
      ok: false,
      status: 400,
      code: 'INVALID_JSON',
      error: 'Request body must be a valid JSON object',
    };
  }

  if (typeof rawBody === 'string') {
    if (Buffer.byteLength(rawBody, 'utf8') > MAX_REQUEST_BODY_BYTES) {
      return {
        ok: false,
        status: 413,
        code: 'PAYLOAD_TOO_LARGE',
        error: `Request body exceeds maximum allowed size of ${MAX_REQUEST_BODY_BYTES} bytes`,
      };
    }
    try {
      const parsed: unknown = JSON.parse(rawBody);
      if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) {
        return {
          ok: false,
          status: 400,
          code: 'INVALID_JSON',
          error: 'Request body must be a JSON object',
        };
      }
      return { ok: true, data: parsed };
    } catch {
      return {
        ok: false,
        status: 400,
        code: 'INVALID_JSON',
        error: 'Malformed JSON in request body',
      };
    }
  }

  if (Buffer.isBuffer(rawBody)) {
    if (rawBody.byteLength > MAX_REQUEST_BODY_BYTES) {
      return {
        ok: false,
        status: 413,
        code: 'PAYLOAD_TOO_LARGE',
        error: `Request body exceeds maximum allowed size of ${MAX_REQUEST_BODY_BYTES} bytes`,
      };
    }
    try {
      const parsed: unknown = JSON.parse(rawBody.toString('utf8'));
      if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) {
        return {
          ok: false,
          status: 400,
          code: 'INVALID_JSON',
          error: 'Request body must be a JSON object',
        };
      }
      return { ok: true, data: parsed };
    } catch {
      return {
        ok: false,
        status: 400,
        code: 'INVALID_JSON',
        error: 'Malformed JSON in request body',
      };
    }
  }

  if (typeof rawBody === 'object' && !Array.isArray(rawBody)) {
    const approxSize = Buffer.byteLength(JSON.stringify(rawBody), 'utf8');
    if (approxSize > MAX_REQUEST_BODY_BYTES) {
      return {
        ok: false,
        status: 413,
        code: 'PAYLOAD_TOO_LARGE',
        error: `Request body exceeds maximum allowed size of ${MAX_REQUEST_BODY_BYTES} bytes`,
      };
    }
    return { ok: true, data: rawBody };
  }

  return {
    ok: false,
    status: 400,
    code: 'INVALID_JSON',
    error: 'Request body must be a JSON object',
  };
}
