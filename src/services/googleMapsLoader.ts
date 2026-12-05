import { getGoogleMapsApiKey } from './api';

type LoadState = 'idle' | 'loading' | 'loaded' | 'error';

let loadState: LoadState = 'idle';
let loadPromise: Promise<typeof google.maps> | null = null;
let authFailed = false;
const authFailureListeners = new Set<() => void>();

declare global {
  interface Window {
    gm_authFailure?: () => void;
  }
}

export function isGoogleMapsAuthFailed(): boolean {
  return authFailed;
}

export function onGoogleMapsAuthFailure(cb: () => void): () => void {
  authFailureListeners.add(cb);
  return () => {
    authFailureListeners.delete(cb);
  };
}

export function loadGoogleMapsApi(): Promise<typeof google.maps> {
  const apiKey = getGoogleMapsApiKey();
  if (!apiKey) {
    return Promise.reject(new Error('VITE_GOOGLE_MAPS_API_KEY is not configured.'));
  }

  if (authFailed) {
    return Promise.reject(new Error('Google Maps API key authentication failed.'));
  }

  if (typeof window !== 'undefined' && window.google?.maps) {
    loadState = 'loaded';
    return Promise.resolve(window.google.maps);
  }

  if (loadState === 'loading' && loadPromise) {
    return loadPromise;
  }

  loadState = 'loading';

  // Register global auth failure handler documented by Google Maps JS API
  window.gm_authFailure = () => {
    authFailed = true;
    loadState = 'error';
    authFailureListeners.forEach((fn) => fn());
  };

  loadPromise = new Promise<typeof google.maps>((resolve, reject) => {
    const existingScript = document.querySelector<HTMLScriptElement>(
      'script[data-hoplink-gmaps="true"]'
    );
    if (existingScript) {
      existingScript.addEventListener('load', () => {
        if (window.google?.maps) {
          loadState = 'loaded';
          resolve(window.google.maps);
        } else {
          loadState = 'error';
          reject(new Error('Google Maps script loaded without window.google.maps.'));
        }
      });
      existingScript.addEventListener('error', () => {
        loadState = 'error';
        reject(new Error('Failed to load Google Maps JavaScript API script.'));
      });
      return;
    }

    const script = document.createElement('script');
    script.src = `https://maps.googleapis.com/maps/api/js?key=${encodeURIComponent(
      apiKey
    )}&v=weekly`;
    script.async = true;
    script.defer = true;
    script.dataset.hoplinkGmaps = 'true';

    script.onload = () => {
      if (authFailed) {
        loadState = 'error';
        reject(new Error('Google Maps API key authentication failed.'));
        return;
      }
      if (window.google?.maps) {
        loadState = 'loaded';
        resolve(window.google.maps);
      } else {
        loadState = 'error';
        reject(new Error('Google Maps API did not initialize properly.'));
      }
    };

    script.onerror = () => {
      loadState = 'error';
      reject(new Error('Network error while loading Google Maps JavaScript API.'));
    };

    document.head.appendChild(script);
  });

  return loadPromise;
}
