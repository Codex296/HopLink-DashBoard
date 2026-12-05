import { query } from './db.js';
import type { SosPacketInput } from './validation.js';

let schemaReadyPromise: Promise<void> | null = null;

/**
 * Automatically creates the `sos_alerts` table and indexes on first invocation
 * if they do not already exist, removing the need for manual SQL setup.
 */
export async function ensureSosSchema(): Promise<void> {
  if (!schemaReadyPromise) {
    schemaReadyPromise = (async () => {
      await query(`
        CREATE TABLE IF NOT EXISTS public.sos_alerts (
          id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
          packet_id       TEXT NOT NULL,
          sender_node_id  TEXT NOT NULL,
          sender_name     TEXT NOT NULL,
          message         TEXT NOT NULL,
          hop_count       INTEGER NOT NULL,
          hop_path        JSONB NOT NULL,
          gateway_node_id TEXT NOT NULL,
          gateway_name    TEXT NOT NULL,
          created_at_ms   BIGINT NOT NULL,
          uploaded_at_ms  BIGINT NOT NULL,
          latitude        DOUBLE PRECISION NULL,
          longitude       DOUBLE PRECISION NULL,
          accuracy_meters DOUBLE PRECISION NULL,
          received_at     TIMESTAMPTZ NOT NULL DEFAULT NOW(),
          CONSTRAINT sos_alerts_packet_id_unique UNIQUE (packet_id),
          CONSTRAINT sos_alerts_hop_count_nonneg CHECK (hop_count >= 0),
          CONSTRAINT sos_alerts_hop_path_is_array CHECK (jsonb_typeof(hop_path) = 'array'),
          CONSTRAINT sos_alerts_created_at_ms_positive CHECK (created_at_ms > 0),
          CONSTRAINT sos_alerts_uploaded_at_ms_positive CHECK (uploaded_at_ms > 0),
          CONSTRAINT sos_alerts_latitude_range CHECK (latitude IS NULL OR (latitude >= -90 AND latitude <= 90)),
          CONSTRAINT sos_alerts_longitude_range CHECK (longitude IS NULL OR (longitude >= -180 AND longitude <= 180)),
          CONSTRAINT sos_alerts_accuracy_nonneg CHECK (accuracy_meters IS NULL OR accuracy_meters >= 0)
        );
        CREATE INDEX IF NOT EXISTS idx_sos_alerts_newest_first
          ON public.sos_alerts (received_at DESC, created_at_ms DESC);
        CREATE INDEX IF NOT EXISTS idx_sos_alerts_sender_node_id
          ON public.sos_alerts (sender_node_id);
        CREATE INDEX IF NOT EXISTS idx_sos_alerts_gateway_node_id
          ON public.sos_alerts (gateway_node_id);
        CREATE INDEX IF NOT EXISTS idx_sos_alerts_created_at_ms_desc
          ON public.sos_alerts (created_at_ms DESC);
      `);
    })().catch((err) => {
      schemaReadyPromise = null;
      throw err;
    });
  }
  return schemaReadyPromise;
}

export interface SosAlertResponse {
  packetId: string;
  senderNodeId: string;
  senderName: string;
  message: string;
  hopCount: number;
  hopPath: string[];
  gatewayNodeId: string;
  gatewayName: string;
  createdAtMs: number;
  uploadedAtMs: number;
  latitude: number | null;
  longitude: number | null;
  accuracyMeters: number | null;
  receivedAt: string;
}

interface SosAlertRow {
  packet_id: string;
  sender_node_id: string;
  sender_name: string;
  message: string;
  hop_count: number;
  hop_path: string[];
  gateway_node_id: string;
  gateway_name: string;
  created_at_ms: string | number;
  uploaded_at_ms: string | number;
  latitude: number | null;
  longitude: number | null;
  accuracy_meters: number | null;
  received_at: Date | string;
}

/**
 * Atomically inserts a validated SOS packet into `sos_alerts`.
 * Duplicate `packet_id` values are ignored via `ON CONFLICT (packet_id) DO NOTHING`
 * so original alerts are never overwritten and concurrent duplicates are safe.
 */
export async function insertSosAlert(packet: SosPacketInput): Promise<{ inserted: boolean }> {
  await ensureSosSchema();
  const sql = `
    INSERT INTO public.sos_alerts (
      packet_id,
      sender_node_id,
      sender_name,
      message,
      hop_count,
      hop_path,
      gateway_node_id,
      gateway_name,
      created_at_ms,
      uploaded_at_ms,
      latitude,
      longitude,
      accuracy_meters
    )
    VALUES ($1, $2, $3, $4, $5, $6::jsonb, $7, $8, $9, $10, $11, $12, $13)
    ON CONFLICT (packet_id) DO NOTHING
    RETURNING packet_id
  `;

  const params = [
    packet.packetId,
    packet.senderNodeId,
    packet.senderName,
    packet.message,
    packet.hopCount,
    JSON.stringify(packet.hopPath),
    packet.gatewayNodeId,
    packet.gatewayName,
    packet.createdAtMs,
    packet.uploadedAtMs,
    packet.latitude ?? null,
    packet.longitude ?? null,
    packet.accuracyMeters ?? null,
  ];

  const result = await query<{ packet_id: string }>(sql, params);
  return { inserted: (result.rowCount ?? result.rows.length) > 0 };
}

/**
 * Maps a database row to the camelCase JSON contract expected by the frontend.
 */
function mapRowToAlert(row: SosAlertRow): SosAlertResponse {
  return {
    packetId: row.packet_id,
    senderNodeId: row.sender_node_id,
    senderName: row.sender_name,
    message: row.message,
    hopCount: Number(row.hop_count),
    hopPath: Array.isArray(row.hop_path) ? row.hop_path : [],
    gatewayNodeId: row.gateway_node_id,
    gatewayName: row.gateway_name,
    createdAtMs: Number(row.created_at_ms),
    uploadedAtMs: Number(row.uploaded_at_ms),
    latitude: row.latitude ?? null,
    longitude: row.longitude ?? null,
    accuracyMeters: row.accuracy_meters ?? null,
    receivedAt:
      row.received_at instanceof Date
        ? row.received_at.toISOString()
        : new Date(row.received_at).toISOString(),
  };
}

/**
 * Retrieves SOS alerts ordered newest-first with safe pagination.
 */
export async function listSosAlerts(options: {
  limit: number;
  offset: number;
}): Promise<SosAlertResponse[]> {
  await ensureSosSchema();
  const sql = `
    SELECT
      packet_id,
      sender_node_id,
      sender_name,
      message,
      hop_count,
      hop_path,
      gateway_node_id,
      gateway_name,
      created_at_ms,
      uploaded_at_ms,
      latitude,
      longitude,
      accuracy_meters,
      received_at
    FROM public.sos_alerts
    ORDER BY received_at DESC, created_at_ms DESC
    LIMIT $1 OFFSET $2
  `;

  const result = await query<SosAlertRow>(sql, [options.limit, options.offset]);
  return result.rows.map(mapRowToAlert);
}
