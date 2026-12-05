import React, { useMemo, useState } from 'react';
import { MapPin, MapPinOff, Radio } from 'lucide-react';
import { SosFeed } from '../components/alerts/SosFeed';
import { useSos } from '../context/SosContext';
import { hasValidCoordinates } from '../utils/sos';

type GpsFilter = 'all' | 'with-gps' | 'without-gps';

export const LiveAlertsPage: React.FC = () => {
  const { alerts, searchQuery, setSearchQuery } = useSos();
  const [gpsFilter, setGpsFilter] = useState<GpsFilter>('all');

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return alerts.filter((alert) => {
      if (gpsFilter === 'with-gps' && !hasValidCoordinates(alert)) return false;
      if (gpsFilter === 'without-gps' && hasValidCoordinates(alert)) return false;
      if (q) {
        const matchSender = alert.senderName.toLowerCase().includes(q);
        const matchPacket = alert.packetId.toLowerCase().includes(q);
        const matchMessage = alert.message.toLowerCase().includes(q);
        if (!matchSender && !matchPacket && !matchMessage) return false;
      }
      return true;
    });
  }, [alerts, gpsFilter, searchQuery]);

  return (
    <div className="space-y-4">
      {/* Filter bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-gis-border bg-gis-surface px-4 py-3">
        <div className="flex items-center gap-2">
          <Radio className="h-4 w-4 text-gis-red" />
          <span className="text-xs font-medium text-gis-text">
            Filter Live Dispatch Queue
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Filter sender, packet ID, message..."
            className="h-8 w-56 rounded-md border border-gis-border bg-gis-bg px-3 text-xs text-gis-text placeholder:text-gis-subtle focus:border-gis-borderStrong focus:outline-none"
          />

          <div className="flex items-center rounded-md border border-gis-border bg-gis-bg p-0.5 text-[11px]">
            <button
              type="button"
              onClick={() => setGpsFilter('all')}
              className={`rounded px-2.5 py-1 font-medium transition-colors ${
                gpsFilter === 'all'
                  ? 'bg-gis-elevated text-gis-text'
                  : 'text-gis-muted hover:text-gis-text'
              }`}
            >
              All ({alerts.length})
            </button>
            <button
              type="button"
              onClick={() => setGpsFilter('with-gps')}
              className={`inline-flex items-center gap-1 rounded px-2.5 py-1 font-medium transition-colors ${
                gpsFilter === 'with-gps'
                  ? 'bg-gis-elevated text-gis-green'
                  : 'text-gis-muted hover:text-gis-text'
              }`}
            >
              <MapPin className="h-3 w-3" />
              With GPS
            </button>
            <button
              type="button"
              onClick={() => setGpsFilter('without-gps')}
              className={`inline-flex items-center gap-1 rounded px-2.5 py-1 font-medium transition-colors ${
                gpsFilter === 'without-gps'
                  ? 'bg-gis-elevated text-gis-text'
                  : 'text-gis-muted hover:text-gis-text'
              }`}
            >
              <MapPinOff className="h-3 w-3" />
              No GPS
            </button>
          </div>
        </div>
      </div>

      <SosFeed alerts={filtered} maxHeightClass="max-h-[calc(100vh-15rem)]" />
    </div>
  );
};
