# HOPLINK — Emergency Dispatch Dashboard

Prototype emergency dispatch command center for **HopLink**, a multi-hop civilian SOS relay system.

> **Disclaimer:** This web application is a prototype for emergency dispatch operators. It is **not** connected to government emergency services.

## Tech Stack

- React 18 + TypeScript + Vite
- Tailwind CSS
- React Router
- Google Maps JavaScript API (`@googlemaps/markerclusterer`)
- Recharts
- Lucide React icons

## Local Development

1. **Install dependencies:**

   ```bash
   npm install
   ```

2. **Configure environment variables:**

   Copy `.env.example` to `.env` and fill in your values:

   ```bash
   cp .env.example .env
   ```

   ```env
   VITE_API_BASE_URL=http://localhost:5000
   VITE_GOOGLE_MAPS_API_KEY=YOUR_GOOGLE_MAPS_API_KEY
   ```

   - The dashboard runs cleanly without API keys during UI development (a configuration state is displayed in place of the map, and an explicit **DEMO MODE** toggle is available in **Settings**).

3. **Start the development server:**

   ```bash
   npm run dev
   ```

4. **Run TypeScript check & production build:**

   ```bash
   npm run build
   ```

## Backend API Contract

The dashboard polls `GET ${VITE_API_BASE_URL}/api/sos` every 2 seconds (while the browser tab is active) and expects:

```json
{
  "alerts": [
    {
      "packetId": "example-id",
      "senderNodeId": "sender-node-id",
      "senderName": "Phone A",
      "message": "Emergency message",
      "hopCount": 3,
      "hopPath": ["Phone A", "Phone B", "Phone C", "Phone D"],
      "gatewayNodeId": "gateway-node-id",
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

System health checks query `GET ${VITE_API_BASE_URL}/api/health`.
