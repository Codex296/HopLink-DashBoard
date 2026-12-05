import React from 'react';
import { MetricCards } from '../components/dashboard/MetricCards';
import { AnalyticsCharts } from '../components/analytics/AnalyticsCharts';

export const AnalyticsPage: React.FC = () => {
  return (
    <div className="space-y-4">
      <MetricCards />
      <AnalyticsCharts compact={false} />
    </div>
  );
};
