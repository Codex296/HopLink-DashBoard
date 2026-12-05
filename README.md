# HopLink Emergency Dispatch Dashboard — Backend

Stateless, serverless TypeScript backend for the **HopLink Emergency Dispatch Dashboard**, built for **Vercel Serverless Functions** and **Supabase PostgreSQL**.

> **Prototype Disclaimer:** This backend is a public prototype endpoint designed for the HopLink Android Nearby Connections mesh gateway. It does **not** integrate with official emergency services (e.g., 911/112/PSAPs) and should not be relied upon as a life-safety system without additional authentication, rate limiting, and operational hardening.

---

## Architecture Overview

1. **Offline Civilian (`Phone A`)**: Generates an SOS packet addressed to Emergency Dispatch, including its own `senderNodeId`, `senderName`, `message`, `createdAtMs`, `packetId`, and optional original GPS coordinates (`latitude`, `longitude`, `accuracyMeters`).
2. **Multi-Hop Relays (`Phone B → Phone C`)**: Nearby phones forward the packet via Google Nearby Connections without altering the original civilian's identity, message, timestamps, or GPS coordinates.
3. **Internet Gateway (`Phone D`)**: The first internet-connected node uploads the original packet to `POST /api/sos` on behalf of `Phone A`.
4. **Stateless Backend (`Vercel + Supabase`)**:
   - Validates the packet with Zod.
   - Atomically inserts into Supabase PostgreSQL (`INSERT ... ON CONFLICT (packet_id) DO NOTHING`) so duplicate/concurrent uploads never overwrite the original alert or create duplicates.
   - Serves newest-first alerts to the Dispatch Dashboard via `GET /api/sos` polling.

---

## Project Structure

```text
api/
  sos.ts                  # POST /api/sos & GET /api/sos Vercel handlers
  health.ts               # GET /api/health (canonical) & GET /health (rewrite)
lib/
  db.ts                   # Serverless-safe pg.Pool singleton + SSL configuration
  http.ts                 # Request size limit (64 KB), JSON parsing, CORS, headers
  sos-repository.ts       # Atomic INSERT ON CONFLICT DO NOTHING & newest-first SELECT
  validation.ts           # Zod schemas for POST body & GET pagination query
supabase/
  migrations/
    001_create_sos_alerts.sql  # Table, constraints, unique packet_id, indexes
tests/
  sos-api.test.ts         # Automated Vitest suite (12 test cases)
.env.example              # Environment variable template (secret vs public)
vercel.json               # /health -> /api/health rewrite & security headers
```

---

## API Documentation

### 1. `POST /api/sos`

Ingests an Emergency Dispatch SOS packet from an Android internet gateway.

**Request Body (`application/json`, max 64 KB):**

```json
{
  "packetId": "a27bbabc-1234-5678-90ab-cdef12345678",
  "senderNodeId": "c254e5e8-3521-4c92-b4f2-12ba52f83c3f",
  "senderName": "Phone A",
  "message": "Trapped under rubble, leg injured",
  "hopCount": 3,
  "hopPath": ["Phone A", "Phone B", "Phone C", "Phone D"],
  "gatewayNodeId": "3b9874a1-8668-4ae7-8365-e9309805f242",
  "gatewayName": "Phone D",
  "createdAtMs": 1764935000000,
  "uploadedAtMs": 1764935004500,
  "latitude": 12.9716,
  "longitude": 77.5946,
  "accuracyMeters": 15.0
}
```

- `latitude`, `longitude`, and `accuracyMeters` are **optional** (may be omitted or `null`).
- `latitude`: `[-90, 90]`, `longitude`: `[-180, 180]`, `accuracyMeters`: `>= 0`.
- `hopCount`: integer `>= 0`.
- `createdAtMs`, `uploadedAtMs`: positive integer Unix epoch milliseconds.

**Success Response (`200 OK` — also returned for duplicate `packetId`):**

```json
{
  "ok": true,
  "packetId": "a27bbabc-1234-5678-90ab-cdef12345678"
}
```

**Error Responses:**
- `400 Bad Request` (`INVALID_JSON` / `VALIDATION_ERROR`)
- `413 Payload Too Large` (`PAYLOAD_TOO_LARGE`)
- `405 Method Not Allowed` (`METHOD_NOT_ALLOWED`)
- `503 Service Unavailable` (`DATABASE_ERROR`)

---

### 2. `GET /api/sos`

Returns stored SOS alerts ordered **newest-first** (`received_at DESC, created_at_ms DESC`).

**Optional Query Parameters:**
- `limit`: integer `1..200` (default `50`)
- `offset`: integer `>= 0` (default `0`)

**Success Response (`200 OK`):**

```json
{
  "alerts": [
    {
      "packetId": "a27bbabc-1234-5678-90ab-cdef12345678",
      "senderNodeId": "c254e5e8-3521-4c92-b4f2-12ba52f83c3f",
      "senderName": "Phone A",
      "message": "Trapped under rubble, leg injured",
      "hopCount": 3,
      "hopPath": ["Phone A", "Phone B", "Phone C", "Phone D"],
      "gatewayNodeId": "3b9874a1-8668-4ae7-8365-e9309805f242",
      "gatewayName": "Phone D",
      "createdAtMs": 1764935000000,
      "uploadedAtMs": 1764935004500,
      "latitude": 12.9716,
      "longitude": 77.5946,
      "accuracyMeters": 15,
      "receivedAt": "2026-12-05T10:00:00.000Z"
    }
  ]
}
```

When GPS coordinates were not available on the civilian device, `latitude`, `longitude`, and `accuracyMeters` are returned as `null`.

---

### 3. `GET /api/health` (Canonical) & `GET /health`

Checks live PostgreSQL connectivity (`SELECT 1`).

- **`200 OK`** when database is reachable:
  ```json
  {
    "ok": true,
    "status": "healthy",
    "database": "connected",
    "timestamp": "2026-12-05T10:00:00.000Z"
  }
  ```
- **`503 Service Unavailable`** when database is unreachable:
  ```json
  {
    "ok": false,
    "status": "unhealthy",
    "database": "disconnected",
    "error": "Database unavailable",
    "timestamp": "2026-12-05T10:00:00.000Z"
  }
  ```

---

## Environment Variables

| Variable | Visibility | Required | Description |
| --- | --- | --- | --- |
| `DATABASE_URL` | **SECRET (Server-only)** | Yes | Supabase PostgreSQL Transaction Pooler URL (`port 6543`). Never prefix with `VITE_` or expose to the browser. |
| `DB_SSL` | Server-only | No | Set to `disable` only for local non-SSL Postgres. Leave unset in Vercel. |
| `CORS_ORIGIN` | Server-only | No | Optional allowed origin if frontend is hosted separately. Leave empty for same-origin Vercel deployment. |
| `VITE_API_BASE_URL` | Public (Frontend) | No | Leave empty for same-origin Vercel deployment. |
| `VITE_GOOGLE_MAPS_API_KEY` | Public (Frontend) | Frontend only | Google Maps JS API key for satellite map plotting (restrict by HTTP referrer). |

---

## Deployment Guide (Supabase + Vercel)

1. **Create Supabase Project**: Go to [supabase.com](https://supabase.com), create a new project, and save your database password.
2. **Execute SQL Migration**: Open **SQL Editor** in Supabase, paste the contents of [`supabase/migrations/001_create_sos_alerts.sql`](supabase/migrations/001_create_sos_alerts.sql), and click **Run**.
3. **Get Server Credentials**: In Supabase, click **Connect** → **Transaction pooler** (port `6543`) and copy the PostgreSQL URI. Replace `[YOUR-PASSWORD]` with your database password.
4. **Create / Push GitHub Repository**: Push this repository to GitHub (`main` branch).
5. **Import into Vercel**: In [vercel.com](https://vercel.com), click **Add New → Project**, and import your GitHub repository.
6. **Add Environment Variables in Vercel**: Under **Settings → Environment Variables**, add `DATABASE_URL` for both **Production** and **Preview** environments (and `VITE_GOOGLE_MAPS_API_KEY` once the frontend is integrated).
7. **Deploy**: Trigger a deployment in Vercel.
8. **Test API Endpoints** using `curl`:

```bash
# 1. Health check
curl -i https://your-app.vercel.app/api/health
curl -i https://your-app.vercel.app/health

# 2. Submit SOS with GPS
curl -i -X POST https://your-app.vercel.app/api/sos \
  -H "Content-Type: application/json" \
  -d '{
    "packetId": "a27bbabc-1234-5678-90ab-cdef12345678",
    "senderNodeId": "c254e5e8-3521-4c92-b4f2-12ba52f83c3f",
    "senderName": "Phone A",
    "message": "Trapped under rubble, leg injured",
    "hopCount": 3,
    "hopPath": ["Phone A", "Phone B", "Phone C", "Phone D"],
    "gatewayNodeId": "3b9874a1-8668-4ae7-8365-e9309805f242",
    "gatewayName": "Phone D",
    "createdAtMs": 1764935000000,
    "uploadedAtMs": 1764935004500,
    "latitude": 12.9716,
    "longitude": 77.5946,
    "accuracyMeters": 15.0
  }'

# 3. Poll SOS alerts
curl -i https://your-app.vercel.app/api/sos
```

---

## Local Development & Testing

```bash
# Install dependencies
npm install

# Type-check / build
npm run build

# Run automated test suite
npm test

# Run local Vercel dev server (requires .env.local with DATABASE_URL)
npm run dev
```

---

## Security Limitations of the Public Prototype

- `POST /api/sos` and `GET /api/sos` are unauthenticated to match the current Android gateway and prototype dashboard contract.
- Anyone who discovers the public URL could submit synthetic SOS packets or read alerts.
- Before any real-world deployment, add gateway request signing/API keys, dispatch operator authentication on `GET /api/sos`, and edge rate limiting.
