import React from 'react';
import {
  Clock,
  GitBranch,
  MapPin,
  MapPinOff,
  Radio,
  Router,
} from 'lucide-react';
import { useSos } from '../../context/SosContext';
import type { SosAlert } from '../../types/sos';
import {
  formatCoordinatePair,
  formatRelativeTime,
  formatShortTime,
  getAlertReceiptMs,
  hasValidCoordinates,
} from '../../utils/sos';

interface SosFeedProps {
  alerts?: SosAlert[];
  maxHeightClass?: string;
  compact?: boolean;
}

export const SosFeed: React.FC<SosFeedProps> = ({
  alerts: propAlerts,
  maxHeightClass = 'max-h-[580px]',
  compact = false,
}) => {
  const {
    alerts: contextAlerts,
    selectedPacketId,
    selectAlert,
    newlyArrivedIds,
    isInitialLoading,
  } = useSos();

  const items = propAlerts ?? contextAlerts;

  return (
    <div className="flex flex-col rounded-lg border border-gis-border bg-gis-surface">
      <div className="flex items-center justify-between border-b border-gis-border px-4 py-3">
        <div className="flex items-center gap-2">
          <Radio className="h-4 w-4 text-gis-red" />
          <h2 className="text-xs font-semibold uppercase tracking-wider text-gis-text">
            Live SOS Feed
          </h2>
        </div>
        <span className="rounded bg-gis-elevated px-2 py-0.5 font-mono text-[11px] text-gis-muted">
          {items.length} {items.length === 1 ? 'alert' : 'alerts'}
        </span>
      </div>

      <div className={`flex-1 overflow-y-auto divide-y divide-gis-border ${maxHeightClass}`}>
        {isInitialLoading ? (
          <div className="space-y-3 p-4">
            {[1, 2, 3, 4].map((n) => (
              <div
                key={n}
                className="space-y-2 rounded-md border border-gis-border bg-gis-panel p-3"
              >
                <div className="flex justify-between">
                  <div className="h-4 w-32 animate-pulse rounded bg-gis-elevated" />
                  <div className="h-4 w-14 animate-pulse rounded bg-gis-elevated" />
                </div>
                <div className="h-3 w-full animate-pulse rounded bg-gis-elevated" />
                <div className="h-3 w-2/3 animate-pulse rounded bg-gis-elevated" />
              </div>
            ))}
          </div>
        ) : items.length === 0 ? (
          <div className="flex flex-col items-center justify-center px-6 py-12 text-center">
            <Radio className="h-7 w-7 text-gis-subtle" />
            <p className="mt-3 text-xs font-semibold text-gis-text">
              No SOS Alerts Received
            </p>
            <p className="mt-1 max-w-xs text-[11px] leading-relaxed text-gis-muted">
              Incoming multi-hop SOS packets addressed to Emergency Dispatch will appear here
              automatically.
            </p>
          </div>
        ) : (
          items.map((alert) => {
            const isSelected = alert.packetId === selectedPacketId;
            const isNew = newlyArrivedIds.has(alert.packetId);
            const hasGps = hasValidCoordinates(alert);
            const receiptMs = getAlertReceiptMs(alert);

            return (
              <button
                key={alert.packetId}
                type="button"
                onClick={() => selectAlert(alert.packetId)}
                className={`w-full text-left transition-colors px-4 py-3 border-l-2 focus:outline-none ${
                  isSelected
                    ? 'border-l-gis-red bg-gis-elevated/90'
                    : isNew
                      ? 'border-l-gis-orange animate-new-alert hover:bg-gis-elevated/60'
                      : 'border-l-transparent hover:bg-gis-elevated/50'
                }`}
              >
                {/* Top row: Sender + New badge + Receipt time */}
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="truncate text-xs font-semibold text-gis-text">
                      {alert.senderName}
                    </span>
                    {isNew && (
                      <span className="shrink-0 rounded bg-gis-orangeMuted px-1.5 py-0.5 font-mono text-[9px] font-bold uppercase tracking-wider text-gis-orange border border-gis-orange/30">
                        NEW
                      </span>
                    )}
                  </div>
                  <div
                    className="flex shrink-0 items-center gap-1 font-mono text-[10px] text-gis-muted"
                    title={new Date(receiptMs).toLocaleString()}
                  >
                    <Clock className="h-3 w-3 text-gis-subtle" />
                    <span>{formatRelativeTime(receiptMs)}</span>
                    {!compact && (
                      <span className="hidden sm:inline text-gis-subtle">
                        ({formatShortTime(receiptMs)})
                      </span>
                    )}
                  </div>
                </div>

                {/* Message preview */}
                <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-gis-muted">
                  {alert.message}
                </p>

                {/* Metadata badges */}
                <div className="mt-2.5 flex flex-wrap items-center gap-2 text-[10px]">
                  <span className="inline-flex items-center gap-1 rounded border border-gis-border bg-gis-panel px-1.5 py-0.5 font-mono text-gis-text">
                    <GitBranch className="h-3 w-3 text-gis-orange" />
                    {alert.hopCount} {alert.hopCount === 1 ? 'hop' : 'hops'}
                  </span>

                  {hasGps ? (
                    <span className="inline-flex items-center gap-1 rounded border border-gis-green/30 bg-gis-greenMuted px-1.5 py-0.5 font-mono text-gis-green">
                      <MapPin className="h-3 w-3" />
                      {formatCoordinatePair(alert.latitude, alert.longitude)}
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 rounded border border-gis-border bg-gis-panel px-1.5 py-0.5 text-gis-subtle">
                      <MapPinOff className="h-3 w-3" />
                      Location Unavailable
                    </span>
                  )}

                  {alert.gatewayName && (
                    <span className="inline-flex items-center gap-1 truncate rounded border border-gis-border bg-gis-panel px-1.5 py-0.5 text-gis-muted">
                      <Router className="h-3 w-3 shrink-0 text-gis-subtle" />
                      <span className="truncate max-w-[130px]">GW: {alert.gatewayName}</span>
                    </span>
                  )}
                </div>
              </button>
            );
          })
        )}
      </div>
    </div>
  );
};
