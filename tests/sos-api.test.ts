import type { VercelRequest, VercelResponse } from '@vercel/node';
import { beforeEach, describe, expect, it, vi } from 'vitest';

interface StoredRow {
  packet_id: string;
  sender_node_id: string;
  sender_name: string;
  message: string;
  hop_count: number;
  hop_path: string[];
  gateway_node_id: string;
  gateway_name: string;
  created_at_ms: number;
  uploaded_at_ms: number;
  latitude: number | null;
  longitude: number | null;
  accuracy_meters: number | null;
  received_at: Date;
}

const state = {
  dbAvailable: true,
  rows: [] as StoredRow[],
  receivedClockMs: 1_764_935_005_000,
};

vi.mock('../lib/db.js', () => {
  return {
    checkDatabaseHealth: vi.fn(async () => {
      if (!state.dbAvailable) {
        throw new Error('ECONNREFUSED postgresql://secret:password@db.example.com:5432/postgres');
      }
    }),
    query: vi.fn(async (sql: string, params: unknown[] = []) => {
      if (!state.dbAvailable) {
        throw new Error('ECONNREFUSED postgresql://secret:password@db.example.com:5432/postgres');
      }

      if (sql.includes('INSERT INTO public.sos_alerts')) {
        const [
          packetId,
          senderNodeId,
          senderName,
          message,
          hopCount,
          hopPathJson,
          gatewayNodeId,
          gatewayName,
          createdAtMs,
          uploadedAtMs,
          latitude,
          longitude,
          accuracyMeters,
        ] = params as [
          string,
          string,
          string,
          string,
          number,
          string,
          string,
          string,
          number,
          number,
          number | null,
          number | null,
          number | null,
        ];

        // Atomic ON CONFLICT (packet_id) DO NOTHING simulation
        const exists = state.rows.some((row) => row.packet_id === packetId);
        if (exists) {
          return { rows: [], rowCount: 0 };
        }

        state.receivedClockMs += 1000;
        state.rows.push({
          packet_id: packetId,
          sender_node_id: senderNodeId,
          sender_name: senderName,
          message,
          hop_count: hopCount,
          hop_path: JSON.parse(hopPathJson) as string[],
          gateway_node_id: gatewayNodeId,
          gateway_name: gatewayName,
          created_at_ms: createdAtMs,
          uploaded_at_ms: uploadedAtMs,
          latitude,
          longitude,
          accuracy_meters: accuracyMeters,
          received_at: new Date(state.receivedClockMs),
        });

        return { rows: [{ packet_id: packetId }], rowCount: 1 };
      }

      if (sql.includes('FROM public.sos_alerts')) {
        const [limit, offset] = params as [number, number];
        const sorted = [...state.rows].sort((a, b) => {
          const timeDiff = b.received_at.getTime() - a.received_at.getTime();
          if (timeDiff !== 0) return timeDiff;
          return b.created_at_ms - a.created_at_ms;
        });
        const sliced = sorted.slice(offset, offset + limit);
        return { rows: sliced, rowCount: sliced.length };
      }

      return { rows: [], rowCount: 0 };
    }),
  };
});

import healthHandler from '../api/health.js';
import sosHandler from '../api/sos.js';

function createMockReq(options: {
  method: string;
  body?: unknown;
  query?: Record<string, string | string[]>;
  headers?: Record<string, string>;
}): VercelRequest {
  return {
    method: options.method,
    body: options.body,
    query: options.query ?? {},
    headers: options.headers ?? {},
  } as unknown as VercelRequest;
}

function createMockRes() {
  const headers = new Map<string, string>();
  let statusCode = 200;
  let body: unknown = undefined;
  let ended = false;

  const res = {
    setHeader(key: string, value: string) {
      headers.set(key.toLowerCase(), value);
      return res;
    },
    getHeader(key: string) {
      return headers.get(key.toLowerCase());
    },
    status(code: number) {
      statusCode = code;
      return res;
    },
    json(payload: unknown) {
      body = payload;
      ended = true;
      return res;
    },
    end() {
      ended = true;
      return res;
    },
  } as unknown as VercelResponse;

  return {
    res,
    getStatus: () => statusCode,
    getBody: () => body,
    getHeaders: () => headers,
    isEnded: () => ended,
  };
}

const validPacketWithGps = {
  packetId: 'a27bbabc-1234-5678-90ab-cdef12345678',
  senderNodeId: 'c254e5e8-3521-4c92-b4f2-12ba52f83c3f',
  senderName: 'Phone A',
  message: 'Trapped under rubble, leg injured',
  hopCount: 3,
  hopPath: ['Phone A', 'Phone B', 'Phone C', 'Phone D'],
  gatewayNodeId: '3b9874a1-8668-4ae7-8365-e9309805f242',
  gatewayName: 'Phone D',
  createdAtMs: 1764935000000,
  uploadedAtMs: 1764935004500,
  latitude: 12.9716,
  longitude: 77.5946,
  accuracyMeters: 15.0,
};

describe('HopLink Emergency Dispatch API', () => {
  beforeEach(() => {
    state.dbAvailable = true;
    state.rows = [];
    state.receivedClockMs = 1_764_935_005_000;
  });

  it('1. accepts a valid SOS packet with GPS coordinates', async () => {
    const req = createMockReq({ method: 'POST', body: validPacketWithGps });
    const mock = createMockRes();

    await sosHandler(req, mock.res);

    expect(mock.getStatus()).toBe(200);
    expect(mock.getBody()).toEqual({
      ok: true,
      packetId: validPacketWithGps.packetId,
    });
    expect(state.rows).toHaveLength(1);
    expect(state.rows[0].latitude).toBe(12.9716);
    expect(state.rows[0].longitude).toBe(77.5946);
    expect(state.rows[0].accuracy_meters).toBe(15.0);
  });

  it('2. accepts a valid SOS packet without GPS coordinates and returns null fields', async () => {
    const { latitude: _lat, longitude: _lng, accuracyMeters: _acc, ...withoutGps } =
      validPacketWithGps;

    const postReq = createMockReq({ method: 'POST', body: withoutGps });
    const postMock = createMockRes();
    await sosHandler(postReq, postMock.res);

    expect(postMock.getStatus()).toBe(200);
    expect(postMock.getBody()).toEqual({ ok: true, packetId: withoutGps.packetId });

    const getReq = createMockReq({ method: 'GET' });
    const getMock = createMockRes();
    await sosHandler(getReq, getMock.res);

    expect(getMock.getStatus()).toBe(200);
    const data = getMock.getBody() as { alerts: Array<Record<string, unknown>> };
    expect(data.alerts).toHaveLength(1);
    expect(data.alerts[0].latitude).toBeNull();
    expect(data.alerts[0].longitude).toBeNull();
    expect(data.alerts[0].accuracyMeters).toBeNull();
  });

  it('3. handles duplicate packetId idempotently without overwriting the original alert', async () => {
    const firstReq = createMockReq({ method: 'POST', body: validPacketWithGps });
    const firstMock = createMockRes();
    await sosHandler(firstReq, firstMock.res);
    expect(firstMock.getStatus()).toBe(200);

    const duplicateWithModifiedMessage = {
      ...validPacketWithGps,
      message: 'OVERWRITE ATTEMPT',
      gatewayName: 'Phone Z',
    };
    const dupReq = createMockReq({ method: 'POST', body: duplicateWithModifiedMessage });
    const dupMock = createMockRes();
    await sosHandler(dupReq, dupMock.res);

    expect(dupMock.getStatus()).toBe(200);
    expect(dupMock.getBody()).toEqual({
      ok: true,
      packetId: validPacketWithGps.packetId,
    });
    expect(state.rows).toHaveLength(1);
    expect(state.rows[0].message).toBe('Trapped under rubble, leg injured');
    expect(state.rows[0].gateway_name).toBe('Phone D');
  });

  it('4. handles concurrent duplicate requests safely', async () => {
    const requests = Array.from({ length: 10 }, () => {
      const req = createMockReq({ method: 'POST', body: validPacketWithGps });
      const mock = createMockRes();
      return sosHandler(req, mock.res).then(() => mock);
    });

    const results = await Promise.all(requests);
    for (const result of results) {
      expect(result.getStatus()).toBe(200);
      expect(result.getBody()).toEqual({
        ok: true,
        packetId: validPacketWithGps.packetId,
      });
    }
    expect(state.rows).toHaveLength(1);
  });

  it('5. rejects invalid latitude values', async () => {
    for (const badLat of [-90.1, 90.1, '12.97', Number.NaN]) {
      const req = createMockReq({
        method: 'POST',
        body: { ...validPacketWithGps, latitude: badLat },
      });
      const mock = createMockRes();
      await sosHandler(req, mock.res);

      expect(mock.getStatus()).toBe(400);
      expect((mock.getBody() as { code: string }).code).toBe('VALIDATION_ERROR');
    }
  });

  it('6. rejects invalid longitude values', async () => {
    for (const badLng of [-180.1, 180.1, '77.59']) {
      const req = createMockReq({
        method: 'POST',
        body: { ...validPacketWithGps, longitude: badLng },
      });
      const mock = createMockRes();
      await sosHandler(req, mock.res);

      expect(mock.getStatus()).toBe(400);
      expect((mock.getBody() as { code: string }).code).toBe('VALIDATION_ERROR');
    }
  });

  it('7. rejects missing required fields', async () => {
    const requiredKeys = [
      'packetId',
      'senderNodeId',
      'senderName',
      'message',
      'hopCount',
      'hopPath',
      'gatewayNodeId',
      'gatewayName',
      'createdAtMs',
      'uploadedAtMs',
    ] as const;

    for (const key of requiredKeys) {
      const payload = { ...validPacketWithGps } as Record<string, unknown>;
      delete payload[key];

      const req = createMockReq({ method: 'POST', body: payload });
      const mock = createMockRes();
      await sosHandler(req, mock.res);

      expect(mock.getStatus()).toBe(400);
      expect((mock.getBody() as { code: string }).code).toBe('VALIDATION_ERROR');
    }
  });

  it('8. rejects invalid hopCount values', async () => {
    for (const badHop of [-1, 1.5, '3']) {
      const req = createMockReq({
        method: 'POST',
        body: { ...validPacketWithGps, hopCount: badHop },
      });
      const mock = createMockRes();
      await sosHandler(req, mock.res);

      expect(mock.getStatus()).toBe(400);
      expect((mock.getBody() as { code: string }).code).toBe('VALIDATION_ERROR');
    }
  });

  it('9. rejects invalid timestamp values', async () => {
    for (const badTs of [0, -100, 1764935000000.5, '1764935000000']) {
      const req = createMockReq({
        method: 'POST',
        body: { ...validPacketWithGps, createdAtMs: badTs },
      });
      const mock = createMockRes();
      await sosHandler(req, mock.res);

      expect(mock.getStatus()).toBe(400);
      expect((mock.getBody() as { code: string }).code).toBe('VALIDATION_ERROR');
    }
  });

  it('10. returns 503 without leaking secrets when database is unavailable', async () => {
    state.dbAvailable = false;

    const postReq = createMockReq({ method: 'POST', body: validPacketWithGps });
    const postMock = createMockRes();
    await sosHandler(postReq, postMock.res);
    expect(postMock.getStatus()).toBe(503);
    expect(JSON.stringify(postMock.getBody())).not.toContain('postgresql://');

    const getReq = createMockReq({ method: 'GET' });
    const getMock = createMockRes();
    await sosHandler(getReq, getMock.res);
    expect(getMock.getStatus()).toBe(503);
    expect(JSON.stringify(getMock.getBody())).not.toContain('postgresql://');
  });

  it('11. GET /api/sos returns alerts ordered newest-first and supports pagination', async () => {
    const first = { ...validPacketWithGps, packetId: 'pkt-1', senderName: 'First Sender' };
    const second = { ...validPacketWithGps, packetId: 'pkt-2', senderName: 'Second Sender' };
    const third = { ...validPacketWithGps, packetId: 'pkt-3', senderName: 'Third Sender' };

    for (const pkt of [first, second, third]) {
      const req = createMockReq({ method: 'POST', body: pkt });
      const mock = createMockRes();
      await sosHandler(req, mock.res);
      expect(mock.getStatus()).toBe(200);
    }

    const getReq = createMockReq({ method: 'GET' });
    const getMock = createMockRes();
    await sosHandler(getReq, getMock.res);

    expect(getMock.getStatus()).toBe(200);
    const { alerts } = getMock.getBody() as { alerts: Array<{ packetId: string }> };
    expect(alerts.map((a) => a.packetId)).toEqual(['pkt-3', 'pkt-2', 'pkt-1']);

    const pagedReq = createMockReq({
      method: 'GET',
      query: { limit: '1', offset: '1' },
    });
    const pagedMock = createMockRes();
    await sosHandler(pagedReq, pagedMock.res);
    expect(pagedMock.getStatus()).toBe(200);
    const pagedData = pagedMock.getBody() as { alerts: Array<{ packetId: string }> };
    expect(pagedData.alerts.map((a) => a.packetId)).toEqual(['pkt-2']);
  });

  it('12. GET /api/health reflects actual database connectivity', async () => {
    const okReq = createMockReq({ method: 'GET' });
    const okMock = createMockRes();
    await healthHandler(okReq, okMock.res);
    expect(okMock.getStatus()).toBe(200);
    expect(okMock.getBody()).toMatchObject({
      ok: true,
      status: 'healthy',
      database: 'connected',
    });

    state.dbAvailable = false;
    const failReq = createMockReq({ method: 'GET' });
    const failMock = createMockRes();
    await healthHandler(failReq, failMock.res);
    expect(failMock.getStatus()).toBe(503);
    expect(failMock.getBody()).toMatchObject({
      ok: false,
      status: 'unhealthy',
      database: 'disconnected',
      error: 'Database unavailable',
    });
  });
});
