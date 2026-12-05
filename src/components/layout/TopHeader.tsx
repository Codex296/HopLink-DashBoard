import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Bell,
  Menu,
  RefreshCw,
  Search,
  UserCircle2,
  Wifi,
  WifiOff,
  FlaskConical,
} from 'lucide-react';
import { useClock } from '../../hooks/useClock';
import { useSos } from '../../context/SosContext';
import { formatRelativeTime } from '../../utils/sos';

interface TopHeaderProps {
  title: string;
  onOpenMobileMenu: () => void;
}

export const TopHeader: React.FC<TopHeaderProps> = ({ title, onOpenMobileMenu }) => {
  const now = useClock(1000);
  const navigate = useNavigate();
  const {
    connectionStatus,
    lastSuccessfulRefreshMs,
    isRefreshing,
    refreshNow,
    searchQuery,
    setSearchQuery,
    unreadNewCount,
    clearNewNotifications,
    alerts,
    selectAlert,
  } = useSos();

  const [notifOpen, setNotifOpen] = useState(false);

  const formattedDate = now.toLocaleDateString(undefined, {
    year: 'numeric',
    month: 'short',
    day: '2-digit',
  });
  const formattedTime = now.toLocaleTimeString(undefined, {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
  });

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      navigate('/history');
    }
  };

  const renderConnectionBadge = () => {
    switch (connectionStatus) {
      case 'connected':
        return (
          <div
            className="flex items-center gap-1.5 rounded border border-gis-green/30 bg-gis-greenMuted px-2 py-1 text-[11px] font-medium text-gis-green"
            title={
              lastSuccessfulRefreshMs
                ? `Last refresh: ${new Date(lastSuccessfulRefreshMs).toLocaleTimeString()}`
                : 'Backend connected'
            }
          >
            <span className="h-1.5 w-1.5 rounded-full bg-gis-green" />
            <Wifi className="h-3 w-3" />
            <span className="hidden sm:inline">LIVE</span>
          </div>
        );
      case 'connecting':
        return (
          <div className="flex items-center gap-1.5 rounded border border-gis-borderStrong bg-gis-elevated px-2 py-1 text-[11px] font-medium text-gis-muted">
            <RefreshCw className="h-3 w-3 animate-spin" />
            <span className="hidden sm:inline">CONNECTING</span>
          </div>
        );
      case 'demo':
        return (
          <div className="flex items-center gap-1.5 rounded border border-gis-orange/40 bg-gis-orangeMuted px-2 py-1 text-[11px] font-semibold text-gis-orange">
            <FlaskConical className="h-3 w-3" />
            <span>DEMO MODE</span>
          </div>
        );
      case 'unconfigured':
        return (
          <div className="flex items-center gap-1.5 rounded border border-gis-amber/40 bg-gis-orangeMuted px-2 py-1 text-[11px] font-medium text-gis-amber">
            <WifiOff className="h-3 w-3" />
            <span className="hidden sm:inline">API NOT SET</span>
          </div>
        );
      case 'error':
      default:
        return (
          <div className="flex items-center gap-1.5 rounded border border-gis-red/40 bg-gis-redMuted px-2 py-1 text-[11px] font-medium text-gis-red">
            <WifiOff className="h-3 w-3" />
            <span className="hidden sm:inline">OFFLINE</span>
          </div>
        );
    }
  };

  return (
    <header className="sticky top-0 z-30 flex h-14 items-center justify-between gap-3 border-b border-gis-border bg-gis-surface/95 px-4 backdrop-blur-sm">
      {/* Left: Mobile menu + Page Title */}
      <div className="flex items-center gap-3 min-w-0">
        <button
          type="button"
          onClick={onOpenMobileMenu}
          className="rounded-md border border-gis-border bg-gis-panel p-1.5 text-gis-muted hover:text-gis-text lg:hidden"
          aria-label="Open navigation menu"
        >
          <Menu className="h-4 w-4" />
        </button>

        <div className="min-w-0">
          <h1 className="truncate text-sm font-semibold tracking-wide text-gis-text sm:text-base">
            {title}
          </h1>
        </div>
      </div>

      {/* Center/Right: Search, Status, Clock, Notifications, Operator */}
      <div className="flex items-center gap-2 sm:gap-3">
        {/* Global search */}
        <form onSubmit={handleSearchSubmit} className="relative hidden md:block">
          <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-gis-subtle" />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search sender or packet ID..."
            aria-label="Search alerts by sender name or packet ID"
            className="h-8 w-52 lg:w-64 rounded-md border border-gis-border bg-gis-bg pl-8 pr-3 text-xs text-gis-text placeholder:text-gis-subtle focus:border-gis-borderStrong focus:outline-none"
          />
        </form>

        {/* Connection status + manual refresh */}
        <div className="flex items-center gap-1.5">
          {renderConnectionBadge()}
          <button
            type="button"
            onClick={() => void refreshNow()}
            disabled={isRefreshing || connectionStatus === 'demo'}
            title={
              lastSuccessfulRefreshMs
                ? `Refresh now (last: ${formatRelativeTime(lastSuccessfulRefreshMs)})`
                : 'Refresh SOS feed'
            }
            aria-label="Refresh SOS feed"
            className="flex h-7 w-7 items-center justify-center rounded border border-gis-border bg-gis-panel text-gis-muted transition-colors hover:border-gis-borderStrong hover:text-gis-text disabled:opacity-40"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${isRefreshing ? 'animate-spin' : ''}`} />
          </button>
        </div>

        {/* Date and Time */}
        <div className="hidden xl:flex flex-col items-end border-l border-gis-border pl-3 font-mono leading-tight">
          <span className="text-[11px] font-semibold text-gis-text">{formattedTime}</span>
          <span className="text-[10px] text-gis-muted">{formattedDate}</span>
        </div>

        {/* Notifications */}
        <div className="relative">
          <button
            type="button"
            onClick={() => {
              setNotifOpen((prev) => !prev);
              if (!notifOpen && unreadNewCount > 0) {
                clearNewNotifications();
              }
            }}
            aria-label="Notifications"
            className="relative flex h-8 w-8 items-center justify-center rounded-md border border-gis-border bg-gis-panel text-gis-muted transition-colors hover:border-gis-borderStrong hover:text-gis-text"
          >
            <Bell className="h-4 w-4" />
            {unreadNewCount > 0 && (
              <span className="absolute -right-1 -top-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-gis-red px-1 font-mono text-[10px] font-bold text-white">
                {unreadNewCount > 99 ? '99+' : unreadNewCount}
              </span>
            )}
          </button>

          {notifOpen && (
            <>
              <div
                className="fixed inset-0 z-40"
                onClick={() => setNotifOpen(false)}
                aria-hidden="true"
              />
              <div className="absolute right-0 z-50 mt-2 w-80 rounded-lg border border-gis-borderStrong bg-gis-surface shadow-xl">
                <div className="flex items-center justify-between border-b border-gis-border px-3 py-2">
                  <span className="text-xs font-semibold text-gis-text">
                    Recent Incoming SOS
                  </span>
                  <span className="font-mono text-[10px] text-gis-muted">
                    {alerts.length} total
                  </span>
                </div>
                <div className="max-h-72 overflow-y-auto divide-y divide-gis-border">
                  {alerts.length === 0 ? (
                    <div className="px-3 py-6 text-center text-xs text-gis-muted">
                      No SOS alerts received yet.
                    </div>
                  ) : (
                    alerts.slice(0, 5).map((alert) => (
                      <button
                        key={alert.packetId}
                        type="button"
                        onClick={() => {
                          selectAlert(alert.packetId);
                          setNotifOpen(false);
                        }}
                        className="w-full px-3 py-2.5 text-left transition-colors hover:bg-gis-elevated"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="truncate text-xs font-medium text-gis-text">
                            {alert.senderName}
                          </span>
                          <span className="shrink-0 font-mono text-[10px] text-gis-muted">
                            {formatRelativeTime(alert.receivedAt ?? alert.uploadedAtMs)}
                          </span>
                        </div>
                        <p className="mt-0.5 line-clamp-1 text-[11px] text-gis-muted">
                          {alert.message}
                        </p>
                      </button>
                    ))
                  )}
                </div>
              </div>
            </>
          )}
        </div>

        {/* Operator profile placeholder (no invented identity) */}
        <div
          className="hidden sm:flex items-center gap-2 rounded-md border border-gis-border bg-gis-panel px-2.5 py-1"
          title="Operator console placeholder"
        >
          <UserCircle2 className="h-4 w-4 text-gis-muted" />
          <div className="leading-tight">
            <p className="text-[11px] font-medium text-gis-text">Operator Console</p>
            <p className="text-[10px] text-gis-subtle">Standby Session</p>
          </div>
        </div>
      </div>
    </header>
  );
};
