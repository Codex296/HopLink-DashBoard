import React from 'react';
import {
  CheckCircle2,
  Clock,
  Database,
  Map as MapIcon,
  RefreshCw,
  Server,
  XCircle,
  AlertCircle,
} from 'lucide-react';
import { useSos } from '../context/SosContext';
import { getApiBaseUrl, getGoogleMapsApiKey } from '../services/api';
import { isGoogleMapsAuthFailed } from '../services/googleMapsLoader';
import { formatRelativeTime, formatTimestamp } from '../utils/sos';

export const SystemStatusPage: React.FC = () => {
  const {
    connectionStatus,
    connectionError,
    lastSuccessfulRefreshMs,
    health,
    refreshHealth,
    refreshNow,
    isRefreshing,
    settings,
  } = useSos();

  const apiBaseUrl = getApiBaseUrl();
  const mapsKey = getGoogleMapsApiKey();
  const mapsAuthFailed = isGoogleMapsAuthFailed();

  const apiVerifiedOnline =
    !settings.demoMode && (health?.apiOnline === true || connectionStatus === 'connected');

  const mapsConfigured = Boolean(mapsKey) && !mapsAuthFailed;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-gis-border bg-gis-surface px-4 py-3">
        <div>
          <h2 className="text-xs font-semibold uppercase tracking-wider text-gis-text">
            Service Verification
          </h2>
          <p className="mt-0.5 text-[11px] text-gis-muted">
            Statuses reflect live verification against configured endpoints. Unverified services are
            never marked online.
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            void refreshHealth();
            void refreshNow();
          }}
          disabled={isRefreshing || settings.demoMode}
          className="inline-flex items-center gap-1.5 rounded-md border border-gis-borderStrong bg-gis-elevated px-3 py-1.5 text-xs font-medium text-gis-text transition-colors hover:border-gis-green disabled:opacity-40"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${isRefreshing ? 'animate-spin' : ''}`} />
          <span>Run Health Check</span>
        </button>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {/* Backend API */}
        <StatusCard
          icon={Server}
          title="Backend API"
          statusLabel={
            settings.demoMode
              ? 'DEMO MODE'
              : apiVerifiedOnline
                ? 'ONLINE'
                : apiBaseUrl
                  ? 'OFFLINE / UNREACHABLE'
                  : 'UNCONFIGURED'
          }
          state={
            settings.demoMode
              ? 'warning'
              : apiVerifiedOnline
                ? 'healthy'
                : 'error'
          }
          details={[
            { label: 'Base URL', value: apiBaseUrl || 'Not configured (VITE_API_BASE_URL)' },
            { label: 'Polling Endpoint', value: apiBaseUrl ? `${apiBaseUrl}/api/sos` : '—' },
            {
              label: 'Last Error',
              value: connectionError ?? 'None',
            },
          ]}
        />

        {/* Database Health */}
        <StatusCard
          icon={Database}
          title="Database Health"
          statusLabel={
            settings.demoMode
              ? 'DEMO MODE'
              : health?.databaseStatus === 'healthy'
                ? 'HEALTHY'
                : health?.databaseStatus === 'degraded'
                  ? 'DEGRADED'
                  : health?.databaseStatus === 'unavailable'
                    ? 'UNAVAILABLE'
                    : 'UNVERIFIED'
          }
          state={
            settings.demoMode
              ? 'warning'
              : health?.databaseStatus === 'healthy'
                ? 'healthy'
                : health?.databaseStatus === 'degraded'
                  ? 'warning'
                  : 'error'
          }
          details={[
            { label: 'Health Endpoint', value: health?.endpointUsed ?? 'Not checked yet' },
            { label: 'Reported State', value: health?.rawStatusText ?? 'No health response' },
            {
              label: 'Checked At',
              value: health ? formatTimestamp(health.checkedAtMs) : 'Never',
            },
          ]}
        />

        {/* Google Maps Configuration */}
        <StatusCard
          icon={MapIcon}
          title="Google Maps GIS"
          statusLabel={
            mapsConfigured
              ? 'CONFIGURED'
              : mapsAuthFailed
                ? 'AUTH FAILED'
                : 'KEY MISSING'
          }
          state={mapsConfigured ? 'healthy' : 'warning'}
          details={[
            {
              label: 'API Key Env',
              value: mapsKey ? 'VITE_GOOGLE_MAPS_API_KEY is set' : 'Not configured',
            },
            {
              label: 'Auth Status',
              value: mapsAuthFailed
                ? 'Google Maps reported gm_authFailure'
                : mapsKey
                  ? 'No auth errors detected'
                  : 'Using fallback configuration panel',
            },
            { label: 'Default Layer', value: 'Hybrid (Satellite + Roads/Labels)' },
          ]}
        />

        {/* Last Successful Data Refresh */}
        <StatusCard
          icon={Clock}
          title="Live Data Refresh"
          statusLabel={
            lastSuccessfulRefreshMs
              ? formatRelativeTime(lastSuccessfulRefreshMs).toUpperCase()
              : 'NO REFRESH YET'
          }
          state={lastSuccessfulRefreshMs ? 'healthy' : 'warning'}
          details={[
            {
              label: 'Last Successful Refresh',
              value: lastSuccessfulRefreshMs
                ? formatTimestamp(lastSuccessfulRefreshMs)
                : 'No successful /api/sos response yet',
            },
            {
              label: 'Polling Interval',
              value: `${settings.pollingIntervalMs} ms (pauses when tab hidden)`,
            },
            {
              label: 'Deduplication Key',
              value: 'packetId',
            },
          ]}
        />
      </div>
    </div>
  );
};

interface StatusCardProps {
  icon: React.ComponentType<{ className?: string }>;
  title: string;
  statusLabel: string;
  state: 'healthy' | 'warning' | 'error';
  details: Array<{ label: string; value: string }>;
}

const StatusCard: React.FC<StatusCardProps> = ({
  icon: Icon,
  title,
  statusLabel,
  state,
  details,
}) => {
  const badgeClasses =
    state === 'healthy'
      ? 'border-gis-green/40 bg-gis-greenMuted text-gis-green'
      : state === 'warning'
        ? 'border-gis-orange/40 bg-gis-orangeMuted text-gis-orange'
        : 'border-gis-red/40 bg-gis-redMuted text-gis-red';

  const StateIcon =
    state === 'healthy' ? CheckCircle2 : state === 'warning' ? AlertCircle : XCircle;

  return (
    <div className="rounded-lg border border-gis-border bg-gis-surface p-4 space-y-3">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Icon className="h-4 w-4 text-gis-muted" />
          <h3 className="text-xs font-semibold uppercase tracking-wider text-gis-text">
            {title}
          </h3>
        </div>
        <span
          className={`inline-flex items-center gap-1 rounded border px-2 py-0.5 font-mono text-[10px] font-semibold ${badgeClasses}`}
        >
          <StateIcon className="h-3 w-3" />
          {statusLabel}
        </span>
      </div>

      <div className="space-y-1.5 border-t border-gis-border pt-3 text-xs">
        {details.map((row) => (
          <div key={row.label} className="flex flex-col sm:flex-row sm:justify-between gap-1">
            <span className="text-gis-subtle">{row.label}</span>
            <span className="font-mono text-[11px] text-gis-text break-all sm:text-right">
              {row.value}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
};
