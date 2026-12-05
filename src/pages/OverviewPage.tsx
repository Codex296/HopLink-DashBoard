import React from 'react';
import { MetricCards } from '../components/dashboard/MetricCards';
import { EmergencyMap } from '../components/map/EmergencyMap';
import { SosFeed } from '../components/alerts/SosFeed';
import { AnalyticsCharts } from '../components/analytics/AnalyticsCharts';

export const OverviewPage: React.FC = () => {
  return (
    <div className="space-y-4">
      <MetricCards />

      {/* Main GIS Map + Live SOS Feed */}
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-12">
        <div className="xl:col-span-8">
          <EmergencyMap heightClass="h-[440px] sm:h-[520px] xl:h-[580px]" />
        </div>
        <div className="xl:col-span-4">
          <SosFeed maxHeightClass="max-h-[440px] xl:max-h-[534px]" compact />
        </div>
      </div>

      {/* Compact Analytics Below Map */}
      <section aria-label="Operational analytics summary">
        <AnalyticsCharts compact />
      </section>
    </div>
  );
};
