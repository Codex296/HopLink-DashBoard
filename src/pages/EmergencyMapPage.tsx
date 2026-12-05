import React from 'react';
import { EmergencyMap } from '../components/map/EmergencyMap';
import { SosFeed } from '../components/alerts/SosFeed';

export const EmergencyMapPage: React.FC = () => {
  return (
    <div className="grid grid-cols-1 gap-4 xl:grid-cols-12">
      <div className="xl:col-span-9">
        <EmergencyMap heightClass="h-[520px] xl:h-[calc(100vh-8.5rem)]" />
      </div>
      <div className="xl:col-span-3">
        <SosFeed maxHeightClass="max-h-[520px] xl:max-h-[calc(100vh-11.5rem)]" compact />
      </div>
    </div>
  );
};
