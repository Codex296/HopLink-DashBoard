import React, { useState } from 'react';
import { Link, Outlet, useLocation } from 'react-router-dom';
import { AlertTriangle, FlaskConical } from 'lucide-react';
import { useSos } from '../../context/SosContext';
import { AlertDetailPanel } from '../alerts/AlertDetailPanel';
import { Sidebar } from './Sidebar';
import { TopHeader } from './TopHeader';

const PAGE_TITLES: Record<string, string> = {
  '/': 'Command Overview',
  '/alerts': 'Live SOS Alerts',
  '/map': 'Emergency Satellite GIS Map',
  '/history': 'Alert History & Search',
  '/analytics': 'Operational Analytics',
  '/status': 'System Status & Health',
  '/settings': 'Dispatch Console Settings',
};

export const AppLayout: React.FC = () => {
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const location = useLocation();
  const { connectionStatus, connectionError, alerts, settings, updateSettings } = useSos();

  const title = PAGE_TITLES[location.pathname] ?? 'HOPLINK Emergency Dispatch';

  return (
    <div className="flex min-h-screen bg-gis-bg text-gis-text">
      <Sidebar
        collapsed={sidebarCollapsed}
        onToggleCollapse={() => setSidebarCollapsed((c) => !c)}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
      />

      <div className="flex min-w-0 flex-1 flex-col">
        <TopHeader
          title={title}
          onOpenMobileMenu={() => setMobileMenuOpen(true)}
        />

        {/* Explicit DEMO MODE banner */}
        {settings.demoMode && (
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-gis-orange/30 bg-gis-orangeMuted px-4 py-2 text-xs text-gis-text">
            <div className="flex items-center gap-2">
              <FlaskConical className="h-4 w-4 shrink-0 text-gis-orange" />
              <span>
                <strong className="font-semibold text-gis-orange">DEMO MODE ACTIVE:</strong>{' '}
                Displaying simulated SOS packets for UI preview. Not connected to live backend.
              </span>
            </div>
            <button
              type="button"
              onClick={() => updateSettings({ demoMode: false })}
              className="rounded border border-gis-orange/40 bg-gis-surface px-2.5 py-1 text-[11px] font-medium text-gis-text hover:bg-gis-elevated"
            >
              Exit Demo Mode
            </button>
          </div>
        )}

        {/* Non-destructive backend error banner (preserves existing alerts!) */}
        {!settings.demoMode && (connectionStatus === 'error' || connectionStatus === 'unconfigured') && (
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-gis-red/30 bg-gis-redMuted px-4 py-2 text-xs">
            <div className="flex items-center gap-2 text-gis-text">
              <AlertTriangle className="h-4 w-4 shrink-0 text-gis-red" />
              <span>
                <strong className="font-semibold text-gis-red">
                  {connectionStatus === 'unconfigured'
                    ? 'Backend Not Configured:'
                    : 'Backend Connection Issue:'}
                </strong>{' '}
                {connectionError}
                {alerts.length > 0 && ' — Existing received alerts remain preserved.'}
              </span>
            </div>
            <div className="flex items-center gap-2">
              <Link
                to="/status"
                className="rounded border border-gis-borderStrong bg-gis-surface px-2.5 py-1 text-[11px] font-medium text-gis-text hover:bg-gis-elevated"
              >
                System Status
              </Link>
              <button
                type="button"
                onClick={() => updateSettings({ demoMode: true })}
                className="rounded border border-gis-orange/40 bg-gis-surface px-2.5 py-1 text-[11px] font-medium text-gis-orange hover:bg-gis-elevated"
              >
                Preview DEMO Data
              </button>
            </div>
          </div>
        )}

        <main className="flex-1 p-4 lg:p-5">
          <Outlet />
        </main>
      </div>

      <AlertDetailPanel />
    </div>
  );
};
