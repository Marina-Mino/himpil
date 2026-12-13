import type { GeocodeResult, LngLat } from '../types/himpil';

const NOMINATIM_BASE = 'https://nominatim.openstreetmap.org';
const OSRM_BASE = 'https://router.project-osrm.org';

const REQUEST_HEADERS = {
  'User-Agent': 'HimpilCommuterApp/1.0 (Android; contact: himpil-app@example.com)',
  Accept: 'application/json',
};

interface NominatimItem {
  place_id: number;
  display_name: string;
  name?: string;
  lat: string;
  lon: string;
}

/**
 * Free OpenStreetMap Nominatim place search biased toward the Philippines.
 * Zero API key, $0 billing.
 */
export async function searchPlaces(
  query: string,
  signal?: AbortSignal
): Promise<GeocodeResult[]> {
  const trimmed = query.trim();
  if (trimmed.length < 2) return [];

  const params = new URLSearchParams({
    q: trimmed,
    format: 'jsonv2',
    limit: '6',
    countrycodes: 'ph',
    addressdetails: '1',
  });

  try {
    const res = await fetch(`${NOMINATIM_BASE}/search?${params.toString()}`, {
      headers: REQUEST_HEADERS,
      signal,
    });
    if (!res.ok) return [];
    const data = (await res.json()) as NominatimItem[];
    return data.map((item) => {
      const parts = item.display_name.split(',').map((p) => p.trim());
      return {
        id: String(item.place_id),
        name: item.name || parts[0] || trimmed,
        subtitle: parts.slice(1, 3).join(', '),
        coordinate: [parseFloat(item.lon), parseFloat(item.lat)],
      };
    });
  } catch {
    return [];
  }
}

export async function reverseGeocode(coord: LngLat): Promise<string | null> {
  const [lon, lat] = coord;
  try {
    const res = await fetch(
      `${NOMINATIM_BASE}/reverse?format=jsonv2&lat=${lat}&lon=${lon}&zoom=16`,
      { headers: REQUEST_HEADERS }
    );
    if (!res.ok) return null;
    const data = (await res.json()) as {
      name?: string;
      display_name?: string;
      address?: {
        road?: string;
        suburb?: string;
        city?: string;
        town?: string;
      };
    };
    if (data.name) return data.name;
    const road = data.address?.road;
    const locality = data.address?.suburb || data.address?.city || data.address?.town;
    if (road && locality) return `${road}, ${locality}`;
    if (data.display_name) {
      return data.display_name.split(',').slice(0, 2).join(',').trim();
    }
    return null;
  } catch {
    return null;
  }
}

export interface OsrmRoutePreview {
  coordinates: LngLat[];
  distanceMeters: number;
  durationSeconds: number;
}

/**
 * Optional online route preview via free public OSRM server.
 * Falls back cleanly to null when offline so Himpil remains 100% offline-safe.
 */
export async function fetchOsrmRoute(
  origin: LngLat,
  destination: LngLat
): Promise<OsrmRoutePreview | null> {
  try {
    const url = `${OSRM_BASE}/route/v1/driving/${origin[0]},${origin[1]};${destination[0]},${destination[1]}?overview=full&geometries=geojson`;
    const res = await fetch(url, { headers: REQUEST_HEADERS });
    if (!res.ok) return null;
    const data = (await res.json()) as {
      routes?: Array<{
        distance: number;
        duration: number;
        geometry: { coordinates: LngLat[] };
      }>;
    };
    const route = data.routes?.[0];
    if (!route?.geometry?.coordinates?.length) return null;
    return {
      coordinates: route.geometry.coordinates,
      distanceMeters: route.distance,
      durationSeconds: route.duration,
    };
  } catch {
    return null;
  }
}
