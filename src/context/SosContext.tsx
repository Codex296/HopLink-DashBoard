import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { getDemoAlerts } from '../data/demoAlerts';
import { useSettings } from '../hooks/useSettings';
import { fetchBackendHealth, fetchSosAlerts, getApiBaseUrl } from '../services/api';
import type {
  AppSettings,
  BackendHealthResult,
  ConnectionStatus,
  DashboardMetrics,
  SosAlert,
} from '../types/sos';
import { playDispatchNotificationTone } from '../utils/sound';
import { calculateMetrics, deduplicateAndSortAlerts } from '../utils/sos';

interface SosContextValue {
  alerts: SosAlert[];
  metrics: DashboardMetrics;
  selectedAlert: SosAlert | null;
  selectedPacketId: string | null;
  selectAlert: (packetId: string | null) => void;
  focusRequestTick: number;
  requestMapFocus: (packetId: string) => void;
  newlyArrivedIds: Set<string>;
  unreadNewCount: number;
  clearNewNotifications: () => void;
  connectionStatus: ConnectionStatus;
  connectionError: string | null;
  lastSuccessfulRefreshMs: number | null;
  isInitialLoading: boolean;
  isRefreshing: boolean;
  refreshNow: () => Promise<void>;
  health: BackendHealthResult | null;
  refreshHealth: () => Promise<void>;
  searchQuery: string;
  setSearchQuery: (q: string) => void;
  settings: AppSettings;
  updateSettings: (patch: Partial<AppSettings>) => void;
  resetSettings: () => void;
}

const SosContext = createContext<SosContextValue | undefined>(undefined);

export const SosProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { settings, updateSettings, resetSettings } = useSettings();

  const [alerts, setAlerts] = useState<SosAlert[]>([]);
  const [selectedPacketId, setSelectedPacketId] = useState<string | null>(null);
  const [focusRequestTick, setFocusRequestTick] = useState(0);
  const [newlyArrivedIds, setNewlyArrivedIds] = useState<Set<string>>(new Set());
  const [unreadNewCount, setUnreadNewCount] = useState(0);

  const [connectionStatus, setConnectionStatus] = useState<ConnectionStatus>(() =>
    getApiBaseUrl() ? 'connecting' : 'unconfigured'
  );
  const [connectionError, setConnectionError] = useState<string | null>(null);
  const [lastSuccessfulRefreshMs, setLastSuccessfulRefreshMs] = useState<number | null>(null);
  const [isInitialLoading, setIsInitialLoading] = useState<boolean>(() => Boolean(getApiBaseUrl()));
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [health, setHealth] = useState<BackendHealthResult | null>(null);
  const [searchQuery, setSearchQuery] = useState('');

  const inFlightRef = useRef(false);
  const hasCompletedFirstFetchRef = useRef(false);
  const soundEnabledRef = useRef(settings.soundEnabled);
  soundEnabledRef.current = settings.soundEnabled;

  const demoModeRef = useRef(settings.demoMode);
  demoModeRef.current = settings.demoMode;

  const clearNewNotifications = useCallback(() => {
    setUnreadNewCount(0);
  }, []);

  const selectAlert = useCallback((packetId: string | null) => {
    setSelectedPacketId(packetId);
    if (packetId) {
      setNewlyArrivedIds((prev) => {
        if (!prev.has(packetId)) return prev;
        const next = new Set(prev);
        next.delete(packetId);
        return next;
      });
    }
  }, []);

  const requestMapFocus = useCallback((packetId: string) => {
    setSelectedPacketId(packetId);
    setFocusRequestTick((t) => t + 1);
  }, []);

  const performPoll = useCallback(async () => {
    if (demoModeRef.current) {
      return;
    }

    const baseUrl = getApiBaseUrl();
    if (!baseUrl) {
      setConnectionStatus('unconfigured');
      setConnectionError('VITE_API_BASE_URL is not configured in environment.');
      setIsInitialLoading(false);
      return;
    }

    if (inFlightRef.current) {
      return;
    }

    inFlightRef.current = true;
    setIsRefreshing(true);

    const controller = new AbortController();
    const timeoutId = window.setTimeout(() => controller.abort(), 8000);

    try {
      const incoming = await fetchSosAlerts(controller.signal);
      const isFirstLoad = !hasCompletedFirstFetchRef.current;
      hasCompletedFirstFetchRef.current = true;

      setAlerts((prev) => {
        const { merged, newlyArrivedIds: arrived } = deduplicateAndSortAlerts(prev, incoming);

        if (!isFirstLoad && arrived.length > 0) {
          setNewlyArrivedIds((current) => {
            const next = new Set(current);
            for (const id of arrived) next.add(id);
            return next;
          });
          setUnreadNewCount((c) => c + arrived.length);
          if (soundEnabledRef.current) {
            playDispatchNotificationTone();
          }
        }
        return merged;
      });

      setConnectionStatus('connected');
      setConnectionError(null);
      setLastSuccessfulRefreshMs(Date.now());
    } catch (err) {
      // Preserve existing records during temporary network failures
      setConnectionStatus('error');
      if (err instanceof Error && err.name === 'AbortError') {
        setConnectionError('Request timed out while contacting backend API.');
      } else {
        setConnectionError(
          err instanceof Error ? err.message : 'Unable to reach backend /api/sos endpoint.'
        );
      }
    } finally {
      window.clearTimeout(timeoutId);
      inFlightRef.current = false;
      setIsInitialLoading(false);
      setIsRefreshing(false);
    }
  }, []);

  const refreshHealth = useCallback(async () => {
    const result = await fetchBackendHealth();
    setHealth(result);
  }, []);

  // Handle switching between Demo Mode and Live Backend Mode
  useEffect(() => {
    if (settings.demoMode) {
      const demo = getDemoAlerts();
      setAlerts(demo);
      setSelectedPacketId((prev) => prev ?? demo[0]?.packetId ?? null);
      setConnectionStatus('demo');
      setConnectionError(null);
      setIsInitialLoading(false);
      setLastSuccessfulRefreshMs(Date.now());
      return;
    }

    // Switching back to live mode
    hasCompletedFirstFetchRef.current = false;
    setAlerts([]);
    setSelectedPacketId(null);
    setNewlyArrivedIds(new Set());
    setUnreadNewCount(0);
    setIsInitialLoading(Boolean(getApiBaseUrl()));
    void performPoll();
    void refreshHealth();
  }, [settings.demoMode, performPoll, refreshHealth]);

  // 2-second polling loop (visibility-aware, no overlapping requests)
  useEffect(() => {
    if (settings.demoMode) return;

    const intervalId = window.setInterval(() => {
      if (document.visibilityState === 'visible') {
        void performPoll();
      }
    }, settings.pollingIntervalMs);

    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        void performPoll();
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    return () => {
      window.clearInterval(intervalId);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, [settings.demoMode, settings.pollingIntervalMs, performPoll]);

  // Periodic health check every 15 seconds when visible
  useEffect(() => {
    if (settings.demoMode) return;
    const id = window.setInterval(() => {
      if (document.visibilityState === 'visible') {
        void refreshHealth();
      }
    }, 15000);
    return () => window.clearInterval(id);
  }, [settings.demoMode, refreshHealth]);

  const metrics = useMemo(() => calculateMetrics(alerts), [alerts]);

  const selectedAlert = useMemo(
    () => alerts.find((a) => a.packetId === selectedPacketId) ?? null,
    [alerts, selectedPacketId]
  );

  const value: SosContextValue = {
    alerts,
    metrics,
    selectedAlert,
    selectedPacketId,
    selectAlert,
    focusRequestTick,
    requestMapFocus,
    newlyArrivedIds,
    unreadNewCount,
    clearNewNotifications,
    connectionStatus,
    connectionError,
    lastSuccessfulRefreshMs,
    isInitialLoading,
    isRefreshing,
    refreshNow: performPoll,
    health,
    refreshHealth,
    searchQuery,
    setSearchQuery,
    settings,
    updateSettings,
    resetSettings,
  };

  return <SosContext.Provider value={value}>{children}</SosContext.Provider>;
};

export function useSos(): SosContextValue {
  const ctx = useContext(SosContext);
  if (!ctx) {
    throw new Error('useSos must be used within a SosProvider');
  }
  return ctx;
}
