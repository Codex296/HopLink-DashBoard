import React from 'react';
import { FlaskConical, RotateCcw, Volume2 } from 'lucide-react';
import { useSos } from '../context/SosContext';
import { playDispatchNotificationTone } from '../utils/sound';

export const SettingsPage: React.FC = () => {
  const { settings, updateSettings, resetSettings } = useSos();

  return (
    <div className="max-w-2xl space-y-4">
      <div className="rounded-lg border border-gis-border bg-gis-surface p-4 space-y-4">
        <div className="border-b border-gis-border pb-3">
          <h2 className="text-xs font-semibold uppercase tracking-wider text-gis-text">
            Alert & Map Preferences
          </h2>
          <p className="mt-1 text-[11px] text-gis-muted">
            Settings are stored locally in this browser session.
          </p>
        </div>

        {/* Sound notification toggle (disabled by default) */}
        <div className="flex items-start justify-between gap-4">
          <div className="space-y-0.5">
            <div className="flex items-center gap-2">
              <Volume2 className="h-4 w-4 text-gis-muted" />
              <span className="text-xs font-medium text-gis-text">
                New SOS Audio Notification
              </span>
            </div>
            <p className="text-[11px] text-gis-muted">
              Play a subtle chime when a new SOS packet arrives. Disabled by default.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => playDispatchNotificationTone()}
              className="rounded border border-gis-border bg-gis-panel px-2 py-1 text-[11px] text-gis-muted hover:text-gis-text"
            >
              Test
            </button>
            <ToggleButton
              checked={settings.soundEnabled}
              onChange={(val) => updateSettings({ soundEnabled: val })}
              label="Toggle audio notification"
            />
          </div>
        </div>

        {/* Auto-fit map bounds */}
        <div className="flex items-start justify-between gap-4 border-t border-gis-border pt-4">
          <div className="space-y-0.5">
            <span className="text-xs font-medium text-gis-text">
              Auto-Fit Map Bounds on Initial Load
            </span>
            <p className="text-[11px] text-gis-muted">
              Automatically frame all plotted civilian SOS markers when coordinates first load.
            </p>
          </div>
          <ToggleButton
            checked={settings.autoFitBounds}
            onChange={(val) => updateSettings({ autoFitBounds: val })}
            label="Toggle auto-fit map bounds"
          />
        </div>

        {/* Polling interval */}
        <div className="flex items-start justify-between gap-4 border-t border-gis-border pt-4">
          <div className="space-y-0.5">
            <span className="text-xs font-medium text-gis-text">
              Backend Polling Interval
            </span>
            <p className="text-[11px] text-gis-muted">
              Frequency for polling <code className="font-mono text-gis-text">GET /api/sos</code>{' '}
              while the tab is active.
            </p>
          </div>
          <select
            value={settings.pollingIntervalMs}
            onChange={(e) => updateSettings({ pollingIntervalMs: Number(e.target.value) })}
            aria-label="Polling interval"
            className="h-8 rounded-md border border-gis-border bg-gis-bg px-2.5 text-xs text-gis-text focus:border-gis-borderStrong focus:outline-none"
          >
            <option value={2000}>2 seconds (Default)</option>
            <option value={5000}>5 seconds</option>
            <option value={10000}>10 seconds</option>
          </select>
        </div>
      </div>

      {/* Explicit DEMO mode card */}
      <div className="rounded-lg border border-gis-orange/30 bg-gis-surface p-4 space-y-3">
        <div className="flex items-start justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <FlaskConical className="h-4 w-4 text-gis-orange" />
              <span className="text-xs font-semibold text-gis-text">
                DEMO Data Preview Mode
              </span>
              <span className="rounded bg-gis-orangeMuted px-1.5 py-0.5 font-mono text-[9px] font-bold text-gis-orange">
                DEMO ONLY
              </span>
            </div>
            <p className="text-[11px] leading-relaxed text-gis-muted">
              Loads explicitly labelled simulated SOS packets so you can inspect the map, relay
              path, and analytics without a running backend. Never mixed with real backend alerts.
            </p>
          </div>
          <ToggleButton
            checked={settings.demoMode}
            onChange={(val) => updateSettings({ demoMode: val })}
            label="Toggle DEMO mode"
          />
        </div>
      </div>

      <div className="flex justify-end">
        <button
          type="button"
          onClick={resetSettings}
          className="inline-flex items-center gap-1.5 rounded-md border border-gis-border bg-gis-panel px-3 py-1.5 text-xs font-medium text-gis-muted hover:border-gis-borderStrong hover:text-gis-text"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          <span>Reset to Defaults</span>
        </button>
      </div>
    </div>
  );
};

interface ToggleButtonProps {
  checked: boolean;
  onChange: (next: boolean) => void;
  label: string;
}

const ToggleButton: React.FC<ToggleButtonProps> = ({ checked, onChange, label }) => (
  <button
    type="button"
    role="switch"
    aria-checked={checked}
    aria-label={label}
    onClick={() => onChange(!checked)}
    className={`relative inline-flex h-5 w-9 shrink-0 cursor-pointer rounded-full border transition-colors ${
      checked
        ? 'border-gis-green bg-gis-green'
        : 'border-gis-borderStrong bg-gis-bg'
    }`}
  >
    <span
      className={`pointer-events-none inline-block h-4 w-4 transform rounded-full bg-white shadow transition-transform ${
        checked ? 'translate-x-4' : 'translate-x-0'
      }`}
    />
  </button>
);
