import React from 'react';
import { NavLink } from 'react-router-dom';
import {
  Activity,
  BarChart3,
  ChevronLeft,
  ChevronRight,
  History,
  LayoutDashboard,
  Map as MapIcon,
  Radio,
  Settings,
  X,
} from 'lucide-react';
import { BrandLogo } from '../common/BrandLogo';
import { useSos } from '../../context/SosContext';

interface SidebarProps {
  collapsed: boolean;
  onToggleCollapse: () => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

interface NavItem {
  to: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  badge?: number;
}

export const Sidebar: React.FC<SidebarProps> = ({
  collapsed,
  onToggleCollapse,
  mobileOpen,
  onCloseMobile,
}) => {
  const { metrics, settings } = useSos();

  const navItems: NavItem[] = [
    { to: '/', label: 'Overview', icon: LayoutDashboard },
    {
      to: '/alerts',
      label: 'Live SOS Alerts',
      icon: Radio,
      badge: metrics.activeAlerts > 0 ? metrics.activeAlerts : undefined,
    },
    { to: '/map', label: 'Emergency Map', icon: MapIcon },
    { to: '/history', label: 'Alert History', icon: History },
    { to: '/analytics', label: 'Analytics', icon: BarChart3 },
    { to: '/status', label: 'System Status', icon: Activity },
    { to: '/settings', label: 'Settings', icon: Settings },
  ];

  const navContent = (
    <div className="flex h-full flex-col bg-gis-surface border-r border-gis-border">
      {/* Brand header */}
      <div
        className={`flex h-14 items-center border-b border-gis-border px-3 ${
          collapsed ? 'justify-center' : 'justify-between'
        }`}
      >
        <BrandLogo collapsed={collapsed} />
        <button
          type="button"
          onClick={onCloseMobile}
          className="rounded p-1 text-gis-muted hover:bg-gis-elevated hover:text-gis-text lg:hidden"
          aria-label="Close navigation menu"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {/* Navigation items */}
      <nav className="flex-1 space-y-1 overflow-y-auto px-2.5 py-3" aria-label="Main navigation">
        {navItems.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.to === '/'}
              onClick={onCloseMobile}
              title={collapsed ? item.label : undefined}
              className={({ isActive }) =>
                `group flex items-center gap-3 rounded-md px-2.5 py-2 text-xs font-medium transition-colors ${
                  isActive
                    ? 'bg-gis-elevated text-gis-text border border-gis-borderStrong shadow-sm'
                    : 'text-gis-muted hover:bg-gis-elevated/60 hover:text-gis-text border border-transparent'
                } ${collapsed ? 'justify-center px-2' : ''}`
              }
            >
              {({ isActive }) => (
                <>
                  <Icon
                    className={`h-4 w-4 shrink-0 ${
                      isActive ? 'text-gis-red' : 'text-gis-muted group-hover:text-gis-text'
                    }`}
                  />
                  {!collapsed && (
                    <span className="flex-1 truncate">{item.label}</span>
                  )}
                  {!collapsed && item.badge !== undefined && (
                    <span className="rounded bg-gis-redMuted px-1.5 py-0.5 font-mono text-[10px] font-semibold text-gis-red">
                      {item.badge}
                    </span>
                  )}
                </>
              )}
            </NavLink>
          );
        })}
      </nav>

      {/* Footer notice + Collapse toggle */}
      <div className="border-t border-gis-border p-2.5 space-y-2">
        {!collapsed && (
          <div className="rounded border border-gis-border bg-gis-bg/70 px-2.5 py-2">
            <p className="text-[10px] font-semibold uppercase tracking-wider text-gis-muted">
              Prototype Console
            </p>
            <p className="mt-0.5 text-[11px] leading-snug text-gis-subtle">
              {settings.demoMode
                ? 'DEMO MODE active. Simulated packets only.'
                : 'Not connected to government emergency services.'}
            </p>
          </div>
        )}

        <button
          type="button"
          onClick={onToggleCollapse}
          className="hidden lg:flex w-full items-center justify-center gap-2 rounded-md border border-gis-border bg-gis-panel px-2.5 py-1.5 text-xs font-medium text-gis-muted transition-colors hover:border-gis-borderStrong hover:text-gis-text"
          aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
        >
          {collapsed ? (
            <ChevronRight className="h-4 w-4" />
          ) : (
            <>
              <ChevronLeft className="h-4 w-4" />
              <span>Collapse</span>
            </>
          )}
        </button>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop sidebar */}
      <aside
        className={`hidden lg:block shrink-0 transition-all duration-200 ${
          collapsed ? 'w-16' : 'w-60'
        }`}
      >
        <div className="sticky top-0 h-screen">{navContent}</div>
      </aside>

      {/* Mobile overlay drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-black/70 backdrop-blur-xs"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <div className="relative z-10 w-64 max-w-[80vw] h-full">{navContent}</div>
        </div>
      )}
    </>
  );
};
