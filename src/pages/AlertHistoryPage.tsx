import React, { useMemo, useState } from 'react';
import {
  Calendar,
  ChevronRight,
  MapPin,
  MapPinOff,
  Search,
} from 'lucide-react';
import { useSos } from '../context/SosContext';
import {
  formatCoordinatePair,
  formatTimestamp,
  getAlertReceiptMs,
  hasValidCoordinates,
} from '../utils/sos';

const PAGE_SIZE = 20;

export const AlertHistoryPage: React.FC = () => {
  const { alerts, searchQuery, setSearchQuery, selectAlert, selectedPacketId, isInitialLoading } =
    useSos();

  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [locationFilter, setLocationFilter] = useState<'all' | 'with-gps' | 'without-gps'>('all');
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);

  const filteredAlerts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const fromMs = dateFrom ? new Date(`${dateFrom}T00:00:00`).getTime() : null;
    const toMs = dateTo ? new Date(`${dateTo}T23:59:59.999`).getTime() : null;

    return alerts
      .filter((alert) => {
        if (q) {
          const matchesSender = alert.senderName.toLowerCase().includes(q);
          const matchesPacket = alert.packetId.toLowerCase().includes(q);
          if (!matchesSender && !matchesPacket) return false;
        }

        if (locationFilter === 'with-gps' && !hasValidCoordinates(alert)) return false;
        if (locationFilter === 'without-gps' && hasValidCoordinates(alert)) return false;

        const receiptMs = getAlertReceiptMs(alert);
        if (fromMs !== null && receiptMs < fromMs) return false;
        if (toMs !== null && receiptMs > toMs) return false;

        return true;
      })
      .sort((a, b) => getAlertReceiptMs(b) - getAlertReceiptMs(a));
  }, [alerts, searchQuery, dateFrom, dateTo, locationFilter]);

  const paginated = filteredAlerts.slice(0, visibleCount);
  const hasMore = visibleCount < filteredAlerts.length;

  const clearFilters = () => {
    setSearchQuery('');
    setDateFrom('');
    setDateTo('');
    setLocationFilter('all');
    setVisibleCount(PAGE_SIZE);
  };

  return (
    <div className="space-y-4">
      {/* Search & Filter Controls */}
      <div className="rounded-lg border border-gis-border bg-gis-surface p-4">
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-5">
          {/* Search by sender name or packet ID */}
          <div className="lg:col-span-2">
            <label
              htmlFor="history-search"
              className="block text-[10px] font-semibold uppercase tracking-wider text-gis-muted"
            >
              Sender Name or Packet ID
            </label>
            <div className="relative mt-1">
              <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-gis-subtle" />
              <input
                id="history-search"
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search sender or packetId..."
                className="h-9 w-full rounded-md border border-gis-border bg-gis-bg pl-8 pr-3 text-xs text-gis-text placeholder:text-gis-subtle focus:border-gis-borderStrong focus:outline-none"
              />
            </div>
          </div>

          {/* Date From */}
          <div>
            <label
              htmlFor="history-from"
              className="block text-[10px] font-semibold uppercase tracking-wider text-gis-muted"
            >
              From Date
            </label>
            <div className="relative mt-1">
              <Calendar className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-gis-subtle" />
              <input
                id="history-from"
                type="date"
                value={dateFrom}
                onChange={(e) => setDateFrom(e.target.value)}
                className="h-9 w-full rounded-md border border-gis-border bg-gis-bg pl-8 pr-2 text-xs text-gis-text focus:border-gis-borderStrong focus:outline-none"
              />
            </div>
          </div>

          {/* Date To */}
          <div>
            <label
              htmlFor="history-to"
              className="block text-[10px] font-semibold uppercase tracking-wider text-gis-muted"
            >
              To Date
            </label>
            <div className="relative mt-1">
              <Calendar className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-gis-subtle" />
              <input
                id="history-to"
                type="date"
                value={dateTo}
                onChange={(e) => setDateTo(e.target.value)}
                className="h-9 w-full rounded-md border border-gis-border bg-gis-bg pl-8 pr-2 text-xs text-gis-text focus:border-gis-borderStrong focus:outline-none"
              />
            </div>
          </div>

          {/* Location Availability Filter */}
          <div>
            <label
              htmlFor="history-gps"
              className="block text-[10px] font-semibold uppercase tracking-wider text-gis-muted"
            >
              Location Availability
            </label>
            <select
              id="history-gps"
              value={locationFilter}
              onChange={(e) =>
                setLocationFilter(e.target.value as 'all' | 'with-gps' | 'without-gps')
              }
              className="mt-1 h-9 w-full rounded-md border border-gis-border bg-gis-bg px-2.5 text-xs text-gis-text focus:border-gis-borderStrong focus:outline-none"
            >
              <option value="all">All Alerts</option>
              <option value="with-gps">With GPS Coordinates</option>
              <option value="without-gps">Location Unavailable</option>
            </select>
          </div>
        </div>

        <div className="mt-3 flex items-center justify-between border-t border-gis-border pt-3 text-xs">
          <span className="font-mono text-[11px] text-gis-muted">
            Showing {paginated.length} of {filteredAlerts.length} matching records (newest first)
          </span>
          {(searchQuery || dateFrom || dateTo || locationFilter !== 'all') && (
            <button
              type="button"
              onClick={clearFilters}
              className="text-[11px] font-medium text-gis-orange hover:underline"
            >
              Reset Filters
            </button>
          )}
        </div>
      </div>

      {/* History Table */}
      <div className="overflow-hidden rounded-lg border border-gis-border bg-gis-surface">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-gis-border bg-gis-panel text-[10px] font-semibold uppercase tracking-wider text-gis-muted">
              <tr>
                <th className="px-4 py-3">Sender</th>
                <th className="px-4 py-3">Packet ID</th>
                <th className="px-4 py-3">Message</th>
                <th className="px-4 py-3">Hops</th>
                <th className="px-4 py-3">Civilian GPS</th>
                <th className="px-4 py-3">Gateway</th>
                <th className="px-4 py-3">Received</th>
                <th className="px-4 py-3 text-right">Inspect</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gis-border">
              {isInitialLoading ? (
                <tr>
                  <td colSpan={8} className="px-4 py-8 text-center text-gis-muted">
                    Loading alert history from backend...
                  </td>
                </tr>
              ) : paginated.length === 0 ? (
                <tr>
                  <td colSpan={8} className="px-4 py-12 text-center text-gis-muted">
                    No SOS alerts match the current search and filter criteria.
                  </td>
                </tr>
              ) : (
                paginated.map((alert) => {
                  const hasGps = hasValidCoordinates(alert);
                  const isSelected = alert.packetId === selectedPacketId;
                  return (
                    <tr
                      key={alert.packetId}
                      onClick={() => selectAlert(alert.packetId)}
                      className={`cursor-pointer transition-colors ${
                        isSelected
                          ? 'bg-gis-elevated'
                          : 'hover:bg-gis-elevated/50'
                      }`}
                    >
                      <td className="px-4 py-3 font-medium text-gis-text whitespace-nowrap">
                        {alert.senderName}
                      </td>
                      <td className="px-4 py-3 font-mono text-[11px] text-gis-muted whitespace-nowrap">
                        {alert.packetId}
                      </td>
                      <td className="px-4 py-3 max-w-xs">
                        <p className="line-clamp-1 text-gis-muted">{alert.message}</p>
                      </td>
                      <td className="px-4 py-3 font-mono text-gis-text whitespace-nowrap">
                        {alert.hopCount}
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap">
                        {hasGps ? (
                          <span className="inline-flex items-center gap-1 font-mono text-[11px] text-gis-green">
                            <MapPin className="h-3 w-3" />
                            {formatCoordinatePair(alert.latitude, alert.longitude)}
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-[11px] text-gis-subtle">
                            <MapPinOff className="h-3 w-3" />
                            Unavailable
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3 text-gis-muted whitespace-nowrap">
                        {alert.gatewayName || '—'}
                      </td>
                      <td className="px-4 py-3 font-mono text-[11px] text-gis-muted whitespace-nowrap">
                        {formatTimestamp(alert.receivedAt ?? alert.uploadedAtMs)}
                      </td>
                      <td className="px-4 py-3 text-right">
                        <ChevronRight className="inline h-4 w-4 text-gis-subtle" />
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {hasMore && (
          <div className="border-t border-gis-border bg-gis-panel px-4 py-3 text-center">
            <button
              type="button"
              onClick={() => setVisibleCount((c) => c + PAGE_SIZE)}
              className="rounded-md border border-gis-borderStrong bg-gis-elevated px-4 py-1.5 text-xs font-medium text-gis-text transition-colors hover:border-gis-red"
            >
              Load More ({filteredAlerts.length - paginated.length} remaining)
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
