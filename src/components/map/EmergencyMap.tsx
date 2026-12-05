import React, { useEffect, useMemo, useRef, useState } from 'react';
import { MarkerClusterer, type Cluster, type ClusterStats } from '@googlemaps/markerclusterer';
import {
  Crosshair,
  Info,
  KeyRound,
  Layers,
  MapPinOff,
  Maximize2,
  Minimize2,
  Satellite,
} from 'lucide-react';
import { useSos } from '../../context/SosContext';
import { getGoogleMapsApiKey } from '../../services/api';
import { FUTURE_GIS_LAYERS } from '../../services/gisLayers';
import {
  isGoogleMapsAuthFailed,
  loadGoogleMapsApi,
  onGoogleMapsAuthFailure,
} from '../../services/googleMapsLoader';
import type { MapLayerType, SosAlert } from '../../types/sos';
import { hasValidCoordinates } from '../../utils/sos';

interface EmergencyMapProps {
  heightClass?: string;
}

const LAYER_OPTIONS: { id: MapLayerType; label: string }[] = [
  { id: 'hybrid', label: 'Hybrid' },
  { id: 'satellite', label: 'Satellite' },
  { id: 'roadmap', label: 'Roadmap' },
];

export const EmergencyMap: React.FC<EmergencyMapProps> = ({
  heightClass = 'h-[480px] lg:h-[580px]',
}) => {
  const {
    alerts,
    selectedPacketId,
    selectAlert,
    focusRequestTick,
    newlyArrivedIds,
    settings,
  } = useSos();

  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapCanvasRef = useRef<HTMLDivElement | null>(null);
  const mapInstanceRef = useRef<google.maps.Map | null>(null);
  const clustererRef = useRef<MarkerClusterer | null>(null);
  const markersRef = useRef<Map<string, google.maps.Marker>>(new Map());
  const accuracyCircleRef = useRef<google.maps.Circle | null>(null);
  const hasAutoFittedRef = useRef(false);

  const [mapType, setMapType] = useState<MapLayerType>('hybrid');
  const [mapsReady, setMapsReady] = useState(false);
  const [mapsError, setMapsError] = useState<string | null>(() => {
    if (!getGoogleMapsApiKey()) {
      return 'VITE_GOOGLE_MAPS_API_KEY is missing or set to placeholder.';
    }
    if (isGoogleMapsAuthFailed()) {
      return 'Google Maps API key authentication failed.';
    }
    return null;
  });
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [layersDrawerOpen, setLayersDrawerOpen] = useState(false);
  const [legendExpanded, setLegendExpanded] = useState(true);

  const gpsAlerts = useMemo(
    () => alerts.filter((a): a is SosAlert & { latitude: number; longitude: number } => hasValidCoordinates(a)),
    [alerts]
  );

  // Listen for Google Maps auth failures
  useEffect(() => {
    return onGoogleMapsAuthFailure(() => {
      setMapsError('Google Maps API key authentication failed. Check key restrictions and billing.');
      setMapsReady(false);
    });
  }, []);

  // Initialize Google Maps instance once
  useEffect(() => {
    const apiKey = getGoogleMapsApiKey();
    if (!apiKey) {
      setMapsError('VITE_GOOGLE_MAPS_API_KEY is missing or set to placeholder.');
      return;
    }

    let cancelled = false;

    loadGoogleMapsApi()
      .then((gmaps) => {
        if (cancelled || !mapCanvasRef.current) return;

        if (!mapInstanceRef.current) {
          const map = new gmaps.Map(mapCanvasRef.current, {
            center: { lat: 20.0, lng: 0.0 },
            zoom: 2,
            mapTypeId: mapType,
            disableDefaultUI: true,
            zoomControl: true,
            zoomControlOptions: {
              position: gmaps.ControlPosition.RIGHT_BOTTOM,
            },
            scaleControl: true,
            streetViewControl: false,
            fullscreenControl: false,
            mapTypeControl: false,
            gestureHandling: 'greedy',
            backgroundColor: '#090d14',
          });

          mapInstanceRef.current = map;
          setMapsError(null);
          setMapsReady(true);
        }
      })
      .catch((err) => {
        if (cancelled) return;
        setMapsError(err instanceof Error ? err.message : 'Unable to load Google Maps.');
        setMapsReady(false);
      });

    return () => {
      cancelled = true;
    };
  }, []);

  // Sync mapTypeId when layer selector changes
  useEffect(() => {
    if (mapInstanceRef.current) {
      mapInstanceRef.current.setMapTypeId(mapType);
    }
  }, [mapType]);

  // Track browser fullscreen state
  useEffect(() => {
    const onFsChange = () => {
      setIsFullscreen(document.fullscreenElement === containerRef.current);
    };
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

  // Plot markers & clustering whenever gpsAlerts, selectedPacketId, or newlyArrivedIds change
  useEffect(() => {
    if (!mapsReady || !mapInstanceRef.current || !window.google?.maps) return;
    const gmaps = window.google.maps;
    const map = mapInstanceRef.current;

    // Clear previous clusterer & markers
    if (clustererRef.current) {
      clustererRef.current.clearMarkers();
      clustererRef.current.setMap(null);
      clustererRef.current = null;
    }
    markersRef.current.forEach((m) => m.setMap(null));
    markersRef.current.clear();

    if (accuracyCircleRef.current) {
      accuracyCircleRef.current.setMap(null);
      accuracyCircleRef.current = null;
    }

    const createdMarkers: google.maps.Marker[] = [];

    for (const alert of gpsAlerts) {
      const isSelected = alert.packetId === selectedPacketId;
      const isNew = newlyArrivedIds.has(alert.packetId);

      const fillColor = isSelected ? '#ffffff' : isNew ? '#f76b15' : '#e5484d';
      const strokeColor = isSelected ? '#e5484d' : '#090d14';

      const marker = new gmaps.Marker({
        position: { lat: alert.latitude, lng: alert.longitude },
        title: `${alert.senderName} (${alert.packetId})`,
        zIndex: isSelected ? 1000 : isNew ? 500 : 100,
        icon: {
          path: gmaps.SymbolPath.CIRCLE,
          scale: isSelected ? 10 : isNew ? 8.5 : 7.5,
          fillColor,
          fillOpacity: 1,
          strokeColor,
          strokeWeight: isSelected ? 3.5 : 2,
        },
      });

      marker.addListener('click', () => {
        selectAlert(alert.packetId);
      });

      markersRef.current.set(alert.packetId, marker);
      createdMarkers.push(marker);

      if (isSelected && typeof alert.accuracyMeters === 'number' && alert.accuracyMeters > 0) {
        accuracyCircleRef.current = new gmaps.Circle({
          map,
          center: { lat: alert.latitude, lng: alert.longitude },
          radius: alert.accuracyMeters,
          strokeColor: '#e5484d',
          strokeOpacity: 0.75,
          strokeWeight: 1.5,
          fillColor: '#e5484d',
          fillOpacity: 0.14,
          clickable: false,
        });
      }
    }

    if (createdMarkers.length > 0) {
      clustererRef.current = new MarkerClusterer({
        map,
        markers: createdMarkers,
        renderer: {
          render: (cluster: Cluster, _stats: ClusterStats) => {
            const count = cluster.count;
            const color = count >= 10 ? '#e5484d' : '#f76b15';
            return new gmaps.Marker({
              position: cluster.position,
              zIndex: Number(gmaps.Marker.MAX_ZINDEX) + count,
              label: {
                text: String(count),
                color: '#ffffff',
                fontSize: '11px',
                fontWeight: '700',
              },
              icon: {
                path: gmaps.SymbolPath.CIRCLE,
                scale: count >= 10 ? 17 : 14,
                fillColor: color,
                fillOpacity: 0.92,
                strokeColor: '#090d14',
                strokeWeight: 2.5,
              },
            });
          },
        },
      });

      if (!hasAutoFittedRef.current && settings.autoFitBounds) {
        fitMapToAlerts(map, gpsAlerts, gmaps);
        hasAutoFittedRef.current = true;
      }
    }
  }, [mapsReady, gpsAlerts, selectedPacketId, newlyArrivedIds, selectAlert, settings.autoFitBounds]);

  // Reset auto-fit flag when alerts array clears (e.g. toggling demo mode)
  useEffect(() => {
    if (gpsAlerts.length === 0) {
      hasAutoFittedRef.current = false;
    }
  }, [gpsAlerts.length]);

  // Smooth zoom & pan when an alert is selected or map focus is explicitly requested
  useEffect(() => {
    if (!mapsReady || !mapInstanceRef.current || !selectedPacketId) return;
    const alert = gpsAlerts.find((a) => a.packetId === selectedPacketId);
    if (!alert) return;

    const map = mapInstanceRef.current;
    map.panTo({ lat: alert.latitude, lng: alert.longitude });
    const currentZoom = map.getZoom() ?? 2;
    if (currentZoom < 14) {
      map.setZoom(15);
    }
  }, [mapsReady, selectedPacketId, focusRequestTick, gpsAlerts]);

  const handleFitBounds = () => {
    if (!mapInstanceRef.current || !window.google?.maps || gpsAlerts.length === 0) return;
    fitMapToAlerts(mapInstanceRef.current, gpsAlerts, window.google.maps);
  };

  const handleToggleFullscreen = async () => {
    if (!containerRef.current) return;
    try {
      if (document.fullscreenElement === containerRef.current) {
        await document.exitFullscreen();
      } else {
        await containerRef.current.requestFullscreen();
      }
    } catch {
      // Ignore fullscreen rejection
    }
  };

  return (
    <div
      ref={containerRef}
      className={`relative w-full overflow-hidden rounded-lg border border-gis-border bg-gis-bg ${
        isFullscreen ? 'h-screen w-screen rounded-none border-0' : heightClass
      }`}
    >
      {/* Map canvas */}
      <div ref={mapCanvasRef} className="h-full w-full" />

      {/* Polished Map Configuration State when API key is missing or invalid */}
      {mapsError && (
        <div className="absolute inset-0 z-20 flex flex-col items-center justify-center bg-gis-surface/95 p-6 text-center">
          <div className="max-w-md rounded-lg border border-gis-borderStrong bg-gis-panel p-6 shadow-xl">
            <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-full border border-gis-orange/40 bg-gis-orangeMuted text-gis-orange">
              <KeyRound className="h-5 w-5" />
            </div>
            <h3 className="mt-4 text-sm font-semibold text-gis-text">
              Google Maps GIS Configuration Required
            </h3>
            <p className="mt-2 text-xs leading-relaxed text-gis-muted">
              {mapsError}
            </p>
            <div className="mt-4 rounded border border-gis-border bg-gis-bg px-3 py-2 text-left font-mono text-[11px] text-gis-muted">
              <div># .env</div>
              <div className="text-gis-text">VITE_GOOGLE_MAPS_API_KEY=your_api_key_here</div>
            </div>
            <p className="mt-3 text-[11px] text-gis-subtle">
              All other dispatch modules (live SOS feed, packet inspection, history, analytics, and
              system status) remain fully operational.
            </p>
          </div>
        </div>
      )}

      {/* Empty state when Google Maps is loaded but no alerts have GPS coordinates */}
      {!mapsError && mapsReady && gpsAlerts.length === 0 && (
        <div className="pointer-events-none absolute inset-0 z-10 flex items-center justify-center p-4">
          <div className="pointer-events-auto max-w-sm rounded-lg border border-gis-borderStrong bg-gis-surface/90 px-5 py-4 text-center backdrop-blur-md shadow-lg">
            <MapPinOff className="mx-auto h-6 w-6 text-gis-muted" />
            <p className="mt-2 text-xs font-semibold text-gis-text">
              No Plottable Civilian SOS Coordinates
            </p>
            <p className="mt-1 text-[11px] leading-relaxed text-gis-muted">
              {alerts.length > 0
                ? `${alerts.length} SOS packet(s) received without original sender GPS coordinates. Gateway locations are never substituted.`
                : 'Waiting for incoming SOS packets with valid civilian latitude and longitude.'}
            </p>
          </div>
        </div>
      )}

      {/* Top-Left Floating Layer Selector + Future GIS Layers */}
      <div className="absolute left-3 top-3 z-20 flex flex-wrap items-center gap-2">
        <div
          className="flex items-center rounded-md border border-gis-borderStrong bg-gis-surface/90 p-0.5 backdrop-blur-md shadow-md"
          role="group"
          aria-label="Map base layer selector"
        >
          {LAYER_OPTIONS.map((layer) => (
            <button
              key={layer.id}
              type="button"
              onClick={() => setMapType(layer.id)}
              className={`rounded px-2.5 py-1 text-[11px] font-medium transition-colors ${
                mapType === layer.id
                  ? 'bg-gis-elevated text-gis-text border border-gis-borderStrong'
                  : 'text-gis-muted hover:text-gis-text border border-transparent'
              }`}
            >
              {layer.label}
            </button>
          ))}
        </div>

        <div className="relative">
          <button
            type="button"
            onClick={() => setLayersDrawerOpen((v) => !v)}
            className="flex items-center gap-1.5 rounded-md border border-gis-borderStrong bg-gis-surface/90 px-2.5 py-1.5 text-[11px] font-medium text-gis-muted backdrop-blur-md shadow-md transition-colors hover:text-gis-text"
            aria-expanded={layersDrawerOpen}
          >
            <Layers className="h-3.5 w-3.5" />
            <span>GIS Layers</span>
          </button>

          {layersDrawerOpen && (
            <div className="absolute left-0 mt-1.5 w-72 rounded-lg border border-gis-borderStrong bg-gis-surface/95 p-3 backdrop-blur-md shadow-xl">
              <div className="flex items-center justify-between border-b border-gis-border pb-2">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-gis-text">
                  Verified GIS Overlays
                </span>
                <span className="font-mono text-[10px] text-gis-subtle">Extensible</span>
              </div>
              <div className="mt-2 space-y-2">
                {FUTURE_GIS_LAYERS.map((layer) => (
                  <div
                    key={layer.id}
                    className="rounded border border-gis-border bg-gis-bg/70 px-2.5 py-2 opacity-75"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] font-medium text-gis-text">
                        {layer.label}
                      </span>
                      <span className="rounded bg-gis-elevated px-1.5 py-0.5 font-mono text-[9px] text-gis-subtle">
                        UNCONFIGURED
                      </span>
                    </div>
                    <p className="mt-0.5 text-[10px] leading-snug text-gis-muted">
                      {layer.description}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Top-Right Map Controls: Fit Bounds + Fullscreen */}
      <div className="absolute right-3 top-3 z-20 flex items-center gap-1.5">
        <button
          type="button"
          onClick={handleFitBounds}
          disabled={!mapsReady || gpsAlerts.length === 0}
          title="Fit map to all SOS markers"
          aria-label="Fit map to all SOS markers"
          className="flex h-8 items-center gap-1.5 rounded-md border border-gis-borderStrong bg-gis-surface/90 px-2.5 text-[11px] font-medium text-gis-muted backdrop-blur-md shadow-md transition-colors hover:text-gis-text disabled:opacity-40"
        >
          <Crosshair className="h-3.5 w-3.5" />
          <span className="hidden sm:inline">Fit Bounds</span>
        </button>

        <button
          type="button"
          onClick={() => void handleToggleFullscreen()}
          title={isFullscreen ? 'Exit fullscreen' : 'Fullscreen map'}
          aria-label={isFullscreen ? 'Exit fullscreen' : 'Fullscreen map'}
          className="flex h-8 w-8 items-center justify-center rounded-md border border-gis-borderStrong bg-gis-surface/90 text-gis-muted backdrop-blur-md shadow-md transition-colors hover:text-gis-text"
        >
          {isFullscreen ? (
            <Minimize2 className="h-3.5 w-3.5" />
          ) : (
            <Maximize2 className="h-3.5 w-3.5" />
          )}
        </button>
      </div>

      {/* Bottom-Left Compact Map Legend & Imagery Notice */}
      <div className="absolute bottom-3 left-3 z-20 max-w-xs rounded-md border border-gis-borderStrong bg-gis-surface/90 backdrop-blur-md shadow-md">
        <button
          type="button"
          onClick={() => setLegendExpanded((v) => !v)}
          className="flex w-full items-center justify-between gap-3 px-3 py-1.5 text-left"
        >
          <span className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wider text-gis-text">
            <Satellite className="h-3 w-3 text-gis-muted" />
            GIS Map Legend
          </span>
          <span className="font-mono text-[10px] text-gis-muted">
            {gpsAlerts.length} plotted
          </span>
        </button>

        {legendExpanded && (
          <div className="border-t border-gis-border px-3 py-2 space-y-1.5 text-[11px]">
            <div className="flex items-center gap-2">
              <span className="h-2.5 w-2.5 rounded-full bg-gis-red ring-1 ring-gis-bg" />
              <span className="text-gis-text">Civilian SOS Coordinates</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="h-2.5 w-2.5 rounded-full bg-gis-orange ring-1 ring-gis-bg" />
              <span className="text-gis-text">Newly Received SOS</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="h-2.5 w-2.5 rounded-full bg-white ring-2 ring-gis-red" />
              <span className="text-gis-text">Selected Alert (+ GPS Accuracy)</span>
            </div>
            <div className="flex items-start gap-1.5 border-t border-gis-border pt-1.5 text-[10px] leading-snug text-gis-subtle">
              <Info className="mt-0.5 h-3 w-3 shrink-0 text-gis-muted" />
              <span>
                Satellite imagery is reference base mapping, not live imagery or damage data.
              </span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

function fitMapToAlerts(
  map: google.maps.Map,
  alerts: Array<{ latitude: number; longitude: number }>,
  gmaps: typeof google.maps
) {
  if (alerts.length === 0) return;
  if (alerts.length === 1) {
    map.setCenter({ lat: alerts[0].latitude, lng: alerts[0].longitude });
    map.setZoom(15);
    return;
  }
  const bounds = new gmaps.LatLngBounds();
  for (const a of alerts) {
    bounds.extend({ lat: a.latitude, lng: a.longitude });
  }
  map.fitBounds(bounds, 64);
}
