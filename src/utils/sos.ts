import type { DashboardMetrics, SosAlert } from '../types/sos';

export function hasValidCoordinates(
  alert: Pick<SosAlert, 'latitude' | 'longitude'>
): alert is { latitude: number; longitude: number } {
  return (
    typeof alert.latitude === 'number' &&
    Number.isFinite(alert.latitude) &&
    typeof alert.longitude === 'number' &&
    Number.isFinite(alert.longitude) &&
    alert.latitude >= -90 &&
    alert.latitude <= 90 &&
    alert.longitude >= -180 &&
    alert.longitude <= 180
  );
}

export function getAlertReceiptMs(alert: SosAlert): number {
  if (alert.receivedAt) {
    const parsed = Date.parse(alert.receivedAt);
    if (!Number.isNaN(parsed)) {
      return parsed;
    }
  }
  if (typeof alert.uploadedAtMs === 'number' && Number.isFinite(alert.uploadedAtMs)) {
    return alert.uploadedAtMs;
  }
  return alert.createdAtMs;
}

export function isAlertToday(alert: SosAlert, referenceDate = new Date()): boolean {
  const receiptMs = getAlertReceiptMs(alert);
  if (!Number.isFinite(receiptMs)) return false;
  const d = new Date(receiptMs);
  return (
    d.getFullYear() === referenceDate.getFullYear() &&
    d.getMonth() === referenceDate.getMonth() &&
    d.getDate() === referenceDate.getDate()
  );
}

/**
 * Active alerts are alerts received within the last 24 hours (or all received alerts
 * currently tracked in the dispatch queue without a backend-resolved state).
 * Since the API contract does not include a separate resolved/closed field,
 * we count alerts received in the last 24 hours as Active in the live dispatch window.
 */
export function isAlertActiveWindow(alert: SosAlert, nowMs = Date.now()): boolean {
  const receiptMs = getAlertReceiptMs(alert);
  if (!Number.isFinite(receiptMs)) return false;
  const twentyFourHoursMs = 24 * 60 * 60 * 1000;
  return nowMs - receiptMs <= twentyFourHoursMs;
}

export function calculateMetrics(alerts: SosAlert[], nowMs = Date.now()): DashboardMetrics {
  const refDate = new Date(nowMs);
  let activeAlerts = 0;
  let alertsToday = 0;
  let alertsWithGps = 0;

  for (const alert of alerts) {
    if (isAlertActiveWindow(alert, nowMs)) activeAlerts += 1;
    if (isAlertToday(alert, refDate)) alertsToday += 1;
    if (hasValidCoordinates(alert)) alertsWithGps += 1;
  }

  return {
    totalAlerts: alerts.length,
    activeAlerts,
    alertsToday,
    alertsWithGps,
  };
}

export function deduplicateAndSortAlerts(
  existing: SosAlert[],
  incoming: SosAlert[]
): { merged: SosAlert[]; newlyArrivedIds: string[] } {
  const existingIds = new Set(existing.map((a) => a.packetId));
  const map = new Map<string, SosAlert>();

  for (const item of existing) {
    if (item && item.packetId) {
      map.set(item.packetId, item);
    }
  }

  const newlyArrivedIds: string[] = [];
  for (const item of incoming) {
    if (!item || !item.packetId) continue;
    if (!existingIds.has(item.packetId)) {
      newlyArrivedIds.push(item.packetId);
    }
    map.set(item.packetId, item);
  }

  const merged = Array.from(map.values()).sort(
    (a, b) => getAlertReceiptMs(b) - getAlertReceiptMs(a)
  );

  return { merged, newlyArrivedIds };
}

export function formatTimestamp(msOrIso?: number | string | null): string {
  if (msOrIso === null || msOrIso === undefined || msOrIso === '') {
    return 'Unavailable';
  }
  const date = typeof msOrIso === 'number' ? new Date(msOrIso) : new Date(msOrIso);
  if (Number.isNaN(date.getTime())) {
    return 'Invalid timestamp';
  }
  return date.toLocaleString(undefined, {
    year: 'numeric',
    month: 'short',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
  });
}

export function formatShortTime(msOrIso?: number | string | null): string {
  if (msOrIso === null || msOrIso === undefined || msOrIso === '') {
    return '--:--:--';
  }
  const date = typeof msOrIso === 'number' ? new Date(msOrIso) : new Date(msOrIso);
  if (Number.isNaN(date.getTime())) {
    return '--:--:--';
  }
  return date.toLocaleTimeString(undefined, {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
  });
}

export function formatRelativeTime(msOrIso?: number | string | null, nowMs = Date.now()): string {
  if (msOrIso === null || msOrIso === undefined || msOrIso === '') {
    return 'Unknown';
  }
  const ts = typeof msOrIso === 'number' ? msOrIso : Date.parse(msOrIso);
  if (Number.isNaN(ts)) return 'Unknown';

  const diffSec = Math.max(0, Math.floor((nowMs - ts) / 1000));
  if (diffSec < 10) return 'Just now';
  if (diffSec < 60) return `${diffSec}s ago`;
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;
  const diffDays = Math.floor(diffHr / 24);
  return `${diffDays}d ago`;
}

export function formatCoordinatePair(lat: number, lng: number): string {
  return `${lat.toFixed(5)}, ${lng.toFixed(5)}`;
}
