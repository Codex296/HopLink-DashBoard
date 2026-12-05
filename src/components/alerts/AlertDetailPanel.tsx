import React from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  Clock,
  Crosshair,
  GitBranch,
  MapPin,
  MapPinOff,
  Radio,
  Router,
  ShieldCheck,
  X,
} from 'lucide-react';
import { useSos } from '../../context/SosContext';
import { formatTimestamp, hasValidCoordinates } from '../../utils/sos';

export const AlertDetailPanel: React.FC = () => {
  const { selectedAlert, selectAlert, requestMapFocus } = useSos();
  const navigate = useNavigate();
  const location = useLocation();

  if (!selectedAlert) {
    return null;
  }

  const hasGps = hasValidCoordinates(selectedAlert);

  const handleFocusOnMap = () => {
    requestMapFocus(selectedAlert.packetId);
    if (location.pathname !== '/' && location.pathname !== '/map') {
      navigate('/map');
    }
  };

  return (
    <div
      className="fixed inset-y-0 right-0 z-40 flex w-full max-w-md flex-col border-l border-gis-borderStrong bg-gis-surface shadow-2xl"
      role="dialog"
      aria-label="SOS Alert Details"
    >
      {/* Header */}
      <div className="flex items-center justify-between border-b border-gis-border px-4 py-3">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <span className="h-2 w-2 rounded-full bg-gis-red" />
            <span className="text-xs font-semibold uppercase tracking-wider text-gis-text">
              SOS Packet Inspection
            </span>
          </div>
          <p className="mt-0.5 truncate font-mono text-[11px] text-gis-muted">
            {selectedAlert.packetId}
          </p>
        </div>

        <button
          type="button"
          onClick={() => selectAlert(null)}
          aria-label="Close alert details"
          className="rounded-md border border-gis-border bg-gis-panel p-1.5 text-gis-muted transition-colors hover:border-gis-borderStrong hover:text-gis-text"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {/* Body */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {/* Clear Receipt Status */}
        <div className="rounded-md border border-gis-green/30 bg-gis-greenMuted px-3 py-2.5">
          <div className="flex items-center gap-2">
            <ShieldCheck className="h-4 w-4 shrink-0 text-gis-green" />
            <span className="text-xs font-bold tracking-wide text-gis-green">
              RECEIVED BY DASHBOARD
            </span>
          </div>
          <p className="mt-1 text-[11px] leading-snug text-gis-muted">
            Packet ingested by dispatch backend. Dashboard receipt does not indicate operator
            acknowledgement or field response dispatch.
          </p>
        </div>

        {/* Full SOS Message */}
        <div className="rounded-md border border-gis-red/30 bg-gis-redMuted/60 p-3">
          <p className="text-[10px] font-semibold uppercase tracking-wider text-gis-red">
            Emergency SOS Message
          </p>
          <p className="mt-1.5 whitespace-pre-wrap text-sm leading-relaxed text-gis-text">
            {selectedAlert.message}
          </p>
        </div>

        {/* Original Civilian Sender */}
        <section className="rounded-md border border-gis-border bg-gis-panel p-3 space-y-2">
          <div className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wider text-gis-muted">
            <Radio className="h-3.5 w-3.5 text-gis-red" />
            <span>Original Civilian Sender</span>
          </div>
          <div className="grid grid-cols-1 gap-2 text-xs">
            <DetailRow label="Sender Name" value={selectedAlert.senderName} />
            <DetailRow
              label="Sender Node ID"
              value={selectedAlert.senderNodeId}
              mono
            />
            <DetailRow label="Packet ID" value={selectedAlert.packetId} mono />
          </div>
        </section>

        {/* Original Civilian GPS Coordinates */}
        <section className="rounded-md border border-gis-border bg-gis-panel p-3 space-y-2.5">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wider text-gis-muted">
              {hasGps ? (
                <MapPin className="h-3.5 w-3.5 text-gis-green" />
              ) : (
                <MapPinOff className="h-3.5 w-3.5 text-gis-subtle" />
              )}
              <span>Civilian Location Data</span>
            </div>

            {hasGps && (
              <button
                type="button"
                onClick={handleFocusOnMap}
                className="inline-flex items-center gap-1 rounded border border-gis-borderStrong bg-gis-elevated px-2 py-1 text-[11px] font-medium text-gis-text transition-colors hover:border-gis-red"
              >
                <Crosshair className="h-3 w-3 text-gis-red" />
                <span>Focus on Map</span>
              </button>
            )}
          </div>

          {hasGps ? (
            <div className="grid grid-cols-2 gap-2 text-xs">
              <DetailRow
                label="Original Latitude"
                value={selectedAlert.latitude.toFixed(6)}
                mono
              />
              <DetailRow
                label="Original Longitude"
                value={selectedAlert.longitude.toFixed(6)}
                mono
              />
              <div className="col-span-2">
                <DetailRow
                  label="GPS Accuracy"
                  value={
                    typeof selectedAlert.accuracyMeters === 'number'
                      ? `± ${selectedAlert.accuracyMeters} m`
                      : 'Not reported'
                  }
                  mono
                />
              </div>
            </div>
          ) : (
            <div className="rounded border border-gis-border bg-gis-bg/70 px-3 py-2 text-xs text-gis-muted">
              Location Unavailable — original sender packet did not contain GPS coordinates.
            </div>
          )}
        </section>

        {/* Multi-Hop Relay Path & Gateway */}
        <section className="rounded-md border border-gis-border bg-gis-panel p-3 space-y-2.5">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wider text-gis-muted">
              <GitBranch className="h-3.5 w-3.5 text-gis-orange" />
              <span>Multi-Hop Relay Path</span>
            </div>
            <span className="rounded bg-gis-elevated px-2 py-0.5 font-mono text-[10px] font-semibold text-gis-text">
              {selectedAlert.hopCount} {selectedAlert.hopCount === 1 ? 'hop' : 'hops'}
            </span>
          </div>

          {Array.isArray(selectedAlert.hopPath) && selectedAlert.hopPath.length > 0 ? (
            <div className="flex flex-wrap items-center gap-1.5 rounded border border-gis-border bg-gis-bg/60 p-2.5">
              {selectedAlert.hopPath.map((node, index) => {
                const isFirst = index === 0;
                const isLast = index === selectedAlert.hopPath.length - 1;
                return (
                  <React.Fragment key={`${node}-${index}`}>
                    <span
                      className={`rounded px-2 py-0.5 font-mono text-[11px] border ${
                        isFirst
                          ? 'border-gis-red/40 bg-gis-redMuted text-gis-text'
                          : isLast
                            ? 'border-gis-green/40 bg-gis-greenMuted text-gis-text'
                            : 'border-gis-border bg-gis-elevated text-gis-muted'
                      }`}
                    >
                      {node}
                    </span>
                    {!isLast && <ArrowRight className="h-3 w-3 text-gis-subtle" />}
                  </React.Fragment>
                );
              })}
            </div>
          ) : (
            <p className="text-xs text-gis-subtle">Hop path unavailable.</p>
          )}

          <div className="grid grid-cols-1 gap-2 pt-1 text-xs">
            <div className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wider text-gis-muted">
              <Router className="h-3.5 w-3.5 text-gis-green" />
              <span>Internet Upload Gateway</span>
            </div>
            <DetailRow
              label="Gateway Name"
              value={selectedAlert.gatewayName || 'Unavailable'}
            />
            <DetailRow
              label="Gateway Node ID"
              value={selectedAlert.gatewayNodeId || 'Unavailable'}
              mono
            />
          </div>
        </section>

        {/* Timestamps */}
        <section className="rounded-md border border-gis-border bg-gis-panel p-3 space-y-2">
          <div className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wider text-gis-muted">
            <Clock className="h-3.5 w-3.5 text-gis-muted" />
            <span>Packet Timestamps</span>
          </div>
          <div className="space-y-2 text-xs">
            <DetailRow
              label="Original Creation"
              value={formatTimestamp(selectedAlert.createdAtMs)}
              mono
            />
            <DetailRow
              label="Gateway Upload"
              value={formatTimestamp(selectedAlert.uploadedAtMs)}
              mono
            />
            <DetailRow
              label="Dashboard Receipt"
              value={formatTimestamp(selectedAlert.receivedAt)}
              mono
            />
          </div>
        </section>
      </div>
    </div>
  );
};

interface DetailRowProps {
  label: string;
  value: string;
  mono?: boolean;
}

const DetailRow: React.FC<DetailRowProps> = ({ label, value, mono = false }) => (
  <div className="flex flex-col gap-0.5 rounded border border-gis-border/70 bg-gis-bg/50 px-2.5 py-1.5">
    <span className="text-[10px] uppercase tracking-wider text-gis-subtle">{label}</span>
    <span className={`break-all text-xs text-gis-text ${mono ? 'font-mono' : 'font-medium'}`}>
      {value}
    </span>
  </div>
);
