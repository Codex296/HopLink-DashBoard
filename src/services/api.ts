import type { BackendHealthResult, SosAlert, SosApiResponse } from '../types/sos';

export function getApiBaseUrl(): string {
  const raw = import.meta.env.VITE_API_BASE_URL as string | undefined;
  return raw ? raw.trim().replace(/\/+$/, '') : '';
}

export function getGoogleMapsApiKey(): string {
  const raw = import.meta.env.VITE_GOOGLE_MAPS_API_KEY as string | undefined;
  if (!raw) return '';
  const trimmed = raw.trim();
  if (trimmed === 'YOUR_GOOGLE_MAPS_API_KEY' || trimmed === '') {
    return '';
  }
  return trimmed;
}

export async function fetchSosAlerts(signal?: AbortSignal): Promise<SosAlert[]> {
  const baseUrl = getApiBaseUrl();
  if (!baseUrl) {
    throw new Error('VITE_API_BASE_URL is not configured.');
  }

  const response = await fetch(`${baseUrl}/api/sos`, {
    method: 'GET',
    headers: {
      Accept: 'application/json',
    },
    signal,
  });

  if (!response.ok) {
    throw new Error(`HTTP ${response.status} ${response.statusText || 'Request failed'}`);
  }

  const data = (await response.json()) as Partial<SosApiResponse>;
  if (!data || !Array.isArray(data.alerts)) {
    throw new Error('Invalid response format: expected { alerts: [] }.');
  }

  return data.alerts;
}

export async function fetchBackendHealth(signal?: AbortSignal): Promise<BackendHealthResult> {
  const baseUrl = getApiBaseUrl();
  const checkedAtMs = Date.now();

  if (!baseUrl) {
    return {
      apiOnline: false,
      databaseStatus: 'unknown',
      checkedAtMs,
      endpointUsed: 'Not configured',
      rawStatusText: 'VITE_API_BASE_URL is not set',
      errorMessage: 'Configure VITE_API_BASE_URL in .env to enable backend health checks.',
    };
  }

  const endpoint = `${baseUrl}/api/health`;
  try {
    const response = await fetch(endpoint, {
      method: 'GET',
      headers: { Accept: 'application/json' },
      signal,
    });

    if (!response.ok) {
      return {
        apiOnline: false,
        databaseStatus: 'unavailable',
        checkedAtMs,
        endpointUsed: endpoint,
        rawStatusText: `HTTP ${response.status}`,
        errorMessage: `Health endpoint returned HTTP ${response.status}`,
      };
    }

    let payload: Record<string, unknown> = {};
    try {
      payload = (await response.json()) as Record<string, unknown>;
    } catch {
      return {
        apiOnline: true,
        databaseStatus: 'unknown',
        checkedAtMs,
        endpointUsed: endpoint,
        rawStatusText: 'HTTP 200 (non-JSON body)',
      };
    }

    const dbRaw =
      (typeof payload.database === 'string' && payload.database) ||
      (typeof payload.db === 'string' && payload.db) ||
      (typeof payload.dbStatus === 'string' && payload.dbStatus) ||
      '';

    const dbNormalized = dbRaw.toLowerCase();
    let databaseStatus: BackendHealthResult['databaseStatus'] = 'unknown';
    if (
      dbNormalized === 'ok' ||
      dbNormalized === 'healthy' ||
      dbNormalized === 'connected' ||
      dbNormalized === 'up' ||
      payload.database === true
    ) {
      databaseStatus = 'healthy';
    } else if (dbNormalized === 'degraded') {
      databaseStatus = 'degraded';
    } else if (
      dbNormalized === 'error' ||
      dbNormalized === 'down' ||
      dbNormalized === 'disconnected' ||
      payload.database === false
    ) {
      databaseStatus = 'unavailable';
    }

    const overallStatus =
      typeof payload.status === 'string' ? payload.status : response.ok ? 'ok' : 'error';

    return {
      apiOnline: true,
      databaseStatus,
      checkedAtMs,
      endpointUsed: endpoint,
      rawStatusText: `API: ${overallStatus}${dbRaw ? ` | DB: ${dbRaw}` : ''}`,
    };
  } catch (err) {
    return {
      apiOnline: false,
      databaseStatus: 'unavailable',
      checkedAtMs,
      endpointUsed: endpoint,
      rawStatusText: 'Unreachable',
      errorMessage: err instanceof Error ? err.message : 'Network error',
    };
  }
}
