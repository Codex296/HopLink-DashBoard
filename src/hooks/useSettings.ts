import { useCallback, useState } from 'react';
import type { AppSettings } from '../types/sos';

const STORAGE_KEY = 'hoplink_dispatch_settings_v1';

const DEFAULT_SETTINGS: AppSettings = {
  soundEnabled: false,
  demoMode: false,
  autoFitBounds: true,
  pollingIntervalMs: 2000,
};

function loadInitialSettings(): AppSettings {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_SETTINGS;
    const parsed = JSON.parse(raw) as Partial<AppSettings>;
    return {
      soundEnabled: typeof parsed.soundEnabled === 'boolean' ? parsed.soundEnabled : false,
      demoMode: typeof parsed.demoMode === 'boolean' ? parsed.demoMode : false,
      autoFitBounds: typeof parsed.autoFitBounds === 'boolean' ? parsed.autoFitBounds : true,
      pollingIntervalMs:
        typeof parsed.pollingIntervalMs === 'number' && parsed.pollingIntervalMs >= 1000
          ? parsed.pollingIntervalMs
          : 2000,
    };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export function useSettings() {
  const [settings, setSettings] = useState<AppSettings>(loadInitialSettings);

  const updateSettings = useCallback((patch: Partial<AppSettings>) => {
    setSettings((prev) => {
      const next = { ...prev, ...patch };
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      } catch {
        // Ignore storage quota errors
      }
      return next;
    });
  }, []);

  const resetSettings = useCallback(() => {
    setSettings(DEFAULT_SETTINGS);
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch {
      // Ignore
    }
  }, []);

  return { settings, updateSettings, resetSettings };
}
