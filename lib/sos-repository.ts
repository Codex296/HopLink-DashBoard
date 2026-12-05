import { query } from './db.js';
import type { SosPacketInput } from './validation.js';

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
