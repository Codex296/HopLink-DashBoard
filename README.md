# HOPLINK — Emergency Dispatch Dashboard

Prototype emergency dispatch command center for **HopLink**, a multi-hop civilian SOS relay system.

> **Disclaimer:** This application is a prototype for emergency dispatch operators. It is **not** connected to government emergency services.

## Architecture

- **Frontend:** React 18, TypeScript, Vite, Tailwind CSS, React Router, Google Maps JavaScript API (`@googlemaps/markerclusterer`), Recharts, Lucide React (`src/`)
- **Backend:** Vercel Serverless Functions + Supabase PostgreSQL (`api/`, `lib/`, `supabase/migrations/`)

## Local Development

1. **Install dependencies:**

   ```bash
   npm install
   ```

2. **Configure environment variables:**

   Copy `.env.example` to `.env.local` and configure:
   - `DATABASE_URL` (server-only Supabase PostgreSQL connection string)
   - `VITE_API_BASE_URL` (leave empty for same-origin Vercel deployment, or set e.g. `http://localhost:3000`)
   - `VITE_GOOGLE_MAPS_API_KEY` (Google Maps JavaScript API key)

3. **Run frontend dev server:**

   ```bash
   npm run dev
   ```

4. **Run tests & production build:**

   ```bash
   npm test
   npm run build
   ```
