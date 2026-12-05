import React, { useMemo } from 'react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type { SosAlert } from '../../types/sos';
import { useSos } from '../../context/SosContext';
import { getAlertReceiptMs, hasValidCoordinates } from '../../utils/sos';

interface AnalyticsChartsProps {
  compact?: boolean;
}

const CHART_TOOLTIP_STYLE = {
  backgroundColor: '#0f1622',
  border: '1px solid #2c3d57',
  borderRadius: '6px',
  fontSize: '11px',
  color: '#e6edf6',
};

export const AnalyticsCharts: React.FC<AnalyticsChartsProps> = ({ compact = false }) => {
  const { alerts } = useSos();

  // 1. SOS alerts over time (grouped by hour bucket)
  const timelineData = useMemo(() => {
    if (alerts.length === 0) return [];
    const buckets = new Map<string, { label: string; sortMs: number; count: number }>();

    for (const alert of alerts) {
      const ms = getAlertReceiptMs(alert);
      if (!Number.isFinite(ms)) continue;
      const d = new Date(ms);
      d.setMinutes(0, 0, 0);
      const bucketMs = d.getTime();
      const key = String(bucketMs);
      const label = d.toLocaleTimeString(undefined, {
        month: 'short',
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit',
        hour12: false,
      });

      const existing = buckets.get(key);
      if (existing) {
        existing.count += 1;
      } else {
        buckets.set(key, { label, sortMs: bucketMs, count: 1 });
      }
    }

    return Array.from(buckets.values()).sort((a, b) => a.sortMs - b.sortMs);
  }, [alerts]);

  // 2. SOS alerts grouped by hop count
  const hopData = useMemo(() => {
    if (alerts.length === 0) return [];
    const counts = new Map<number, number>();
    for (const alert of alerts) {
      const hops = typeof alert.hopCount === 'number' ? alert.hopCount : 0;
      counts.set(hops, (counts.get(hops) ?? 0) + 1);
    }
    return Array.from(counts.entries())
      .sort((a, b) => a[0] - b[0])
      .map(([hops, count]) => ({
        hops: `${hops} ${hops === 1 ? 'hop' : 'hops'}`,
        count,
      }));
  }, [alerts]);

  // 3. Alerts with GPS vs without GPS
  const gpsBreakdown = useMemo(() => {
    let withGps = 0;
    let withoutGps = 0;
    for (const alert of alerts) {
      if (hasValidCoordinates(alert)) withGps += 1;
      else withoutGps += 1;
    }
    return [
      { name: 'With GPS', value: withGps, color: '#30a46c' },
      { name: 'No GPS', value: withoutGps, color: '#5e718a' },
    ];
  }, [alerts]);

  // 4. Alerts by geographical coordinate sector (only when actual GPS coordinates exist)
  const geoSectorData = useMemo(() => {
    const gpsOnly = alerts.filter(
      (a): a is SosAlert & { latitude: number; longitude: number } =>
        hasValidCoordinates(a)
    );
    if (gpsOnly.length === 0) return [];

    const sectors = new Map<string, number>();
    for (const a of gpsOnly) {
      // Group by 0.1-degree coordinate grid cell (~11 km) strictly from real coordinates
      const latGrid = (Math.floor(a.latitude * 10) / 10).toFixed(1);
      const lngGrid = (Math.floor(a.longitude * 10) / 10).toFixed(1);
      const label = `${latGrid}°, ${lngGrid}°`;
      sectors.set(label, (sectors.get(label) ?? 0) + 1);
    }
    return Array.from(sectors.entries())
      .map(([sector, count]) => ({ sector, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 8);
  }, [alerts]);

  const chartHeight = compact ? 180 : 240;

  if (alerts.length === 0) {
    return (
      <div className="rounded-lg border border-gis-border bg-gis-surface p-6 text-center">
        <p className="text-xs font-semibold text-gis-text">No Analytics Data Available</p>
        <p className="mt-1 text-[11px] text-gis-muted">
          Charts will populate automatically once SOS alerts are received from the backend.
        </p>
      </div>
    );
  }

  return (
    <div
      className={`grid grid-cols-1 gap-4 ${
        compact ? 'lg:grid-cols-3' : 'lg:grid-cols-2'
      }`}
    >
      {/* SOS Alerts Over Time */}
      <div className="rounded-lg border border-gis-border bg-gis-surface p-4">
        <div className="mb-3 flex items-center justify-between">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-gis-text">
            SOS Alerts Over Time
          </h3>
          <span className="font-mono text-[10px] text-gis-muted">Hourly buckets</span>
        </div>
        <ResponsiveContainer width="100%" height={chartHeight}>
          <AreaChart data={timelineData} margin={{ top: 6, right: 8, left: -20, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#1f2b3e" />
            <XAxis
              dataKey="label"
              tick={{ fill: '#8ea0b8', fontSize: 10 }}
              stroke="#1f2b3e"
            />
            <YAxis
              allowDecimals={false}
              tick={{ fill: '#8ea0b8', fontSize: 10 }}
              stroke="#1f2b3e"
            />
            <Tooltip contentStyle={CHART_TOOLTIP_STYLE} />
            <Area
              type="monotone"
              dataKey="count"
              name="SOS Alerts"
              stroke="#e5484d"
              fill="#e5484d"
              fillOpacity={0.18}
              strokeWidth={2}
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>

      {/* SOS Alerts by Hop Count */}
      <div className="rounded-lg border border-gis-border bg-gis-surface p-4">
        <div className="mb-3 flex items-center justify-between">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-gis-text">
            Alerts by Hop Count
          </h3>
          <span className="font-mono text-[10px] text-gis-muted">Relay distribution</span>
        </div>
        <ResponsiveContainer width="100%" height={chartHeight}>
          <BarChart data={hopData} margin={{ top: 6, right: 8, left: -20, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#1f2b3e" />
            <XAxis
              dataKey="hops"
              tick={{ fill: '#8ea0b8', fontSize: 10 }}
              stroke="#1f2b3e"
            />
            <YAxis
              allowDecimals={false}
              tick={{ fill: '#8ea0b8', fontSize: 10 }}
              stroke="#1f2b3e"
            />
            <Tooltip contentStyle={CHART_TOOLTIP_STYLE} />
            <Bar dataKey="count" name="Packets" fill="#f76b15" radius={[4, 4, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </div>

      {/* GPS Availability */}
      <div className="rounded-lg border border-gis-border bg-gis-surface p-4">
        <div className="mb-3 flex items-center justify-between">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-gis-text">
            GPS Coordinate Availability
          </h3>
          <span className="font-mono text-[10px] text-gis-muted">Original sender</span>
        </div>
        <div className="flex items-center gap-4">
          <div className="flex-1">
            <ResponsiveContainer width="100%" height={chartHeight}>
              <PieChart>
                <Pie
                  data={gpsBreakdown}
                  dataKey="value"
                  nameKey="name"
                  innerRadius={compact ? 42 : 55}
                  outerRadius={compact ? 64 : 82}
                  paddingAngle={3}
                  stroke="#090d14"
                  strokeWidth={2}
                >
                  {gpsBreakdown.map((entry) => (
                    <Cell key={entry.name} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip contentStyle={CHART_TOOLTIP_STYLE} />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div className="space-y-2 pr-2 text-xs">
            {gpsBreakdown.map((item) => (
              <div key={item.name} className="flex items-center gap-2">
                <span
                  className="h-2.5 w-2.5 rounded-sm"
                  style={{ backgroundColor: item.color }}
                />
                <span className="text-gis-muted">{item.name}:</span>
                <span className="font-mono font-semibold text-gis-text">{item.value}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Alerts by Geographical Coordinate Grid (only on full Analytics page & only if GPS data exists) */}
      {!compact && (
        <div className="rounded-lg border border-gis-border bg-gis-surface p-4">
          <div className="mb-3 flex items-center justify-between">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-gis-text">
              Alerts by Coordinate Grid (0.1°)
            </h3>
            <span className="font-mono text-[10px] text-gis-muted">GPS-verified only</span>
          </div>
          {geoSectorData.length === 0 ? (
            <div className="flex h-[240px] items-center justify-center text-center text-xs text-gis-muted">
              No alerts contain valid GPS coordinates to group by geographical area.
            </div>
          ) : (
            <ResponsiveContainer width="100%" height={chartHeight}>
              <BarChart
                data={geoSectorData}
                layout="vertical"
                margin={{ top: 6, right: 16, left: 20, bottom: 0 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#1f2b3e" />
                <XAxis
                  type="number"
                  allowDecimals={false}
                  tick={{ fill: '#8ea0b8', fontSize: 10 }}
                  stroke="#1f2b3e"
                />
                <YAxis
                  type="category"
                  dataKey="sector"
                  width={84}
                  tick={{ fill: '#8ea0b8', fontSize: 10 }}
                  stroke="#1f2b3e"
                />
                <Tooltip contentStyle={CHART_TOOLTIP_STYLE} />
                <Bar dataKey="count" name="SOS Alerts" fill="#30a46c" radius={[0, 4, 4, 0]} />
              </BarChart>
            </ResponsiveContainer>
          )}
        </div>
      )}
    </div>
  );
};
