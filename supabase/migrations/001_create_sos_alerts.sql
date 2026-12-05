-- ============================================================================
-- HopLink Emergency Dispatch Dashboard - Supabase PostgreSQL Migration
-- Migration: 001_create_sos_alerts.sql
-- ============================================================================
-- Execute this script in the Supabase SQL Editor (or via Supabase CLI).
-- Safe to run on a fresh database; uses IF NOT EXISTS where appropriate.

CREATE EXTENSION IF NOT EXISTS pgcrypto;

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

    -- Deduplication: one stored alert per packet_id (first-write-wins via ON CONFLICT DO NOTHING)
    CONSTRAINT sos_alerts_packet_id_unique UNIQUE (packet_id),

    -- Non-empty string invariants
    CONSTRAINT sos_alerts_packet_id_nonempty CHECK (char_length(trim(packet_id)) > 0),
    CONSTRAINT sos_alerts_sender_node_id_nonempty CHECK (char_length(trim(sender_node_id)) > 0),
    CONSTRAINT sos_alerts_sender_name_nonempty CHECK (char_length(trim(sender_name)) > 0),
    CONSTRAINT sos_alerts_message_nonempty CHECK (char_length(trim(message)) > 0),
    CONSTRAINT sos_alerts_gateway_node_id_nonempty CHECK (char_length(trim(gateway_node_id)) > 0),
    CONSTRAINT sos_alerts_gateway_name_nonempty CHECK (char_length(trim(gateway_name)) > 0),

    -- Hop count and hop path invariants
    CONSTRAINT sos_alerts_hop_count_nonneg CHECK (hop_count >= 0),
    CONSTRAINT sos_alerts_hop_path_is_array CHECK (jsonb_typeof(hop_path) = 'array'),

    -- Timestamp invariants (Unix epoch milliseconds)
    CONSTRAINT sos_alerts_created_at_ms_positive CHECK (created_at_ms > 0),
    CONSTRAINT sos_alerts_uploaded_at_ms_positive CHECK (uploaded_at_ms > 0),

    -- Original civilian GPS coordinate bounds (NULL allowed when GPS unavailable)
    CONSTRAINT sos_alerts_latitude_range CHECK (latitude IS NULL OR (latitude >= -90 AND latitude <= 90)),
    CONSTRAINT sos_alerts_longitude_range CHECK (longitude IS NULL OR (longitude >= -180 AND longitude <= 180)),
    CONSTRAINT sos_alerts_accuracy_nonneg CHECK (accuracy_meters IS NULL OR accuracy_meters >= 0)
);

-- Primary index for newest-first dashboard polling (GET /api/sos)
CREATE INDEX IF NOT EXISTS idx_sos_alerts_newest_first
    ON public.sos_alerts (received_at DESC, created_at_ms DESC);

-- Useful indexes for filtering / operational queries
CREATE INDEX IF NOT EXISTS idx_sos_alerts_sender_node_id
    ON public.sos_alerts (sender_node_id);

CREATE INDEX IF NOT EXISTS idx_sos_alerts_gateway_node_id
    ON public.sos_alerts (gateway_node_id);

CREATE INDEX IF NOT EXISTS idx_sos_alerts_created_at_ms_desc
    ON public.sos_alerts (created_at_ms DESC);
