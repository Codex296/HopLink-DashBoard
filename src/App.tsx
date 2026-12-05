import React from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { SosProvider } from './context/SosContext';
import { AppLayout } from './components/layout/AppLayout';
import { OverviewPage } from './pages/OverviewPage';
import { LiveAlertsPage } from './pages/LiveAlertsPage';
import { EmergencyMapPage } from './pages/EmergencyMapPage';
import { AlertHistoryPage } from './pages/AlertHistoryPage';
import { AnalyticsPage } from './pages/AnalyticsPage';
import { SystemStatusPage } from './pages/SystemStatusPage';
import { SettingsPage } from './pages/SettingsPage';

export const App: React.FC = () => {
  return (
    <SosProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<AppLayout />}>
            <Route index element={<OverviewPage />} />
            <Route path="alerts" element={<LiveAlertsPage />} />
            <Route path="map" element={<EmergencyMapPage />} />
            <Route path="history" element={<AlertHistoryPage />} />
            <Route path="analytics" element={<AnalyticsPage />} />
            <Route path="status" element={<SystemStatusPage />} />
            <Route path="settings" element={<SettingsPage />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Route>
        </Routes>
      </BrowserRouter>
    </SosProvider>
  );
};

export default App;
