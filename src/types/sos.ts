export interface SosAlert {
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
  latitude?: number | null;
  longitude?: number | null;
  accuracyMeters?: number | null;
  receivedAt?: string | null;
}

export interface SosApiResponse {
  alerts: SosAlert[];
}

export type MapLayerType = 'hybrid' | 'satellite' | 'roadmap';

export type FutureGisLayerId =
  | 'administrative-boundaries'
  | 'sos-density-heatmap'
  | 'flood-risk-overlays'
  | 'verified-disaster-layers';

export interface GisLayerDefinition {
  id: FutureGisLayerId;
  label: string;
  description: string;
  available: boolean;
}

export type ConnectionStatus =
  | 'connecting'
  | 'connected'
  | 'error'
  | 'unconfigured'
  | 'demo';

export interface BackendHealthResult {
  apiOnline: boolean;
  databaseStatus: 'healthy' | 'degraded' | 'unavailable' | 'unknown';
  checkedAtMs: number;
  endpointUsed: string;
  rawStatusText: string;
  errorMessage?: string;
}

export interface AppSettings {
  soundEnabled: boolean;
  demoMode: boolean;
  autoFitBounds: boolean;
  pollingIntervalMs: number;
}

export interface DashboardMetrics {
  totalAlerts: number;
  activeAlerts: number;
  alertsToday: number;
  alertsWithGps: number;
}
