import React from 'react';
import { Activity, MapPin, Radio, ShieldAlert } from 'lucide-react';
import { useSos } from '../../context/SosContext';

export const MetricCards: React.FC = () => {
  const { metrics, alerts, isInitialLoading } = useSos();

  const gpsPercentage =
    metrics.totalAlerts > 0
      ? Math.round((metrics.alertsWithGps / metrics.totalAlerts) * 100)
      : 0;

  const cards = [
    {
      label: 'Total SOS Alerts',
      value: metrics.totalAlerts,
      sublabel: 'Deduplicated packets received',
      icon: ShieldAlert,
      accent: 'text-gis-text',
      iconBg: 'bg-gis-elevated text-gis-muted',
    },
    {
      label: 'Active Alerts (24h)',
      value: metrics.activeAlerts,
      sublabel: 'Received in last 24 hours',
      icon: Radio,
      accent: metrics.activeAlerts > 0 ? 'text-gis-red' : 'text-gis-text',
      iconBg:
        metrics.activeAlerts > 0
          ? 'bg-gis-redMuted text-gis-red'
          : 'bg-gis-elevated text-gis-muted',
    },
    {
      label: 'Alerts Received Today',
      value: metrics.alertsToday,
      sublabel: 'Local calendar date',
      icon: Activity,
      accent: metrics.alertsToday > 0 ? 'text-gis-orange' : 'text-gis-text',
      iconBg:
        metrics.alertsToday > 0
          ? 'bg-gis-orangeMuted text-gis-orange'
          : 'bg-gis-elevated text-gis-muted',
    },
    {
      label: 'Alerts With GPS Location',
      value: metrics.alertsWithGps,
      sublabel:
        alerts.length > 0 ? `${gpsPercentage}% of received packets` : 'Original sender coordinates',
      icon: MapPin,
      accent: 'text-gis-green',
      iconBg: 'bg-gis-greenMuted text-gis-green',
    },
  ];

  return (
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
      {cards.map((card) => {
        const Icon = card.icon;
        return (
          <div
            key={card.label}
            className="flex items-center justify-between rounded-lg border border-gis-border bg-gis-surface px-4 py-3 transition-colors hover:border-gis-borderStrong"
          >
            <div className="min-w-0">
              <p className="text-[11px] font-medium uppercase tracking-wider text-gis-muted">
                {card.label}
              </p>
              {isInitialLoading ? (
                <div className="mt-1.5 h-7 w-16 animate-pulse rounded bg-gis-elevated" />
              ) : (
                <p className={`mt-0.5 font-mono text-2xl font-semibold ${card.accent}`}>
                  {card.value}
                </p>
              )}
              <p className="mt-0.5 truncate text-[11px] text-gis-subtle">{card.sublabel}</p>
            </div>
            <div
              className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-md border border-gis-border ${card.iconBg}`}
            >
              <Icon className="h-4 w-4" />
            </div>
          </div>
        );
      })}
    </div>
  );
};
