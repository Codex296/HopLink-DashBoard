import type { GisLayerDefinition } from '../types/sos';

/**
 * Extensible registry for future verified GIS overlays.
 * No simulated or unverified overlays are rendered in this prototype.
 */
export const FUTURE_GIS_LAYERS: GisLayerDefinition[] = [
  {
    id: 'administrative-boundaries',
    label: 'Administrative Boundaries',
    description: 'Official municipal and district boundary GeoJSON (awaiting verified source).',
    available: false,
  },
  {
    id: 'sos-density-heatmap',
    label: 'SOS Density Heatmap',
    description: 'Spatial clustering layer derived from verified SOS coordinates.',
    available: false,
  },
  {
    id: 'flood-risk-overlays',
    label: 'Flood-Risk Overlays',
    description: 'Hydrological hazard polygons (awaiting authoritative agency feed).',
    available: false,
  },
  {
    id: 'verified-disaster-layers',
    label: 'Verified Disaster Layers',
    description: 'Official emergency agency situational layers (not connected).',
    available: false,
  },
];
