import type { GeocodeResult, LngLat } from '../types/himpil';

const ARCGIS_GEOCODE_BASE =
  'https://geocode.arcgis.com/arcgis/rest/services/World/GeocodeServer';
const NOMINATIM_BASE = 'https://nominatim.openstreetmap.org';
const OSRM_BASE = 'https://router.project-osrm.org';

const NOMINATIM_HEADERS = {
  'User-Agent': 'HimpilAndroid/1.0 (https://github.com/Marina-Mino/himpil)',
  Referer: 'https://github.com/Marina-Mino/himpil',
  Accept: 'application/json',
};

interface ArcGisCandidate {
  address: string;
  location: { x: number; y: number };
  attributes?: {
    PlaceName?: string;
    City?: string;
    Subregion?: string;
    Region?: string;
  };
}

interface NominatimItem {
  place_id: number;
  display_name: string;
  name?: string;
  lat: string;
  lon: string;
}

/**
 * Primary $0 landmark & address search using ArcGIS World Geocoder
 * (works reliably on Android OkHttp without API keys and finds PH malls,
 * MRT/LRT stations, campuses, streets, and subdivisions).
 */
async function searchArcGis(
  query: string,
  biasCoord?: LngLat,
  signal?: AbortSignal
): Promise<GeocodeResult[]> {
  const params = new URLSearchParams({
    SingleLine: query,
    countryCode: 'PHL',
    outFields: 'PlaceName,City,Subregion,Region',
    maxLocations: '6',
    f: 'json',
  });
  if (biasCoord) {
    params.set('location', `${biasCoord[0]},${biasCoord[1]}`);
  }

  const res = await fetch(
    `${ARCGIS_GEOCODE_BASE}/findAddressCandidates?${params.toString()}`,
    { signal }
  );
  if (!res.ok) return [];
  const data = (await res.json()) as { candidates?: ArcGisCandidate[] };
  if (!Array.isArray(data.candidates)) return [];

  const seen = new Set<string>();
  const results: GeocodeResult[] = [];
  for (let i = 0; i < data.candidates.length; i++) {
    const c = data.candidates[i];
    if (!c.location || !Number.isFinite(c.location.x) || !Number.isFinite(c.location.y)) {
      continue;
    }
    const placeName =
      c.attributes?.PlaceName?.trim() ||
      c.address.split(',')[0]?.trim() ||
      query;
    const key = `${placeName.toLowerCase()}-${c.location.x.toFixed(3)}-${c.location.y.toFixed(3)}`;
    if (seen.has(key)) continue;
    seen.add(key);

    const city = c.attributes?.City || c.attributes?.Subregion || '';
    const region = c.attributes?.Region || '';
    const subtitle = [city, region].filter(Boolean).join(', ') || c.address;

    results.push({
      id: `arcgis-${i}-${c.location.x.toFixed(4)}-${c.location.y.toFixed(4)}`,
      name: placeName,
      subtitle,
      coordinate: [c.location.x, c.location.y],
    });
  }
  return results;
}

/**
 * Fallback $0 search using OpenStreetMap Nominatim with compliant headers.
 */
async function searchNominatim(
  query: string,
  signal?: AbortSignal
): Promise<GeocodeResult[]> {
  const params = new URLSearchParams({
    q: query,
    format: 'jsonv2',
    limit: '6',
    countrycodes: 'ph',
    addressdetails: '1',
  });

  const res = await fetch(`${NOMINATIM_BASE}/search?${params.toString()}`, {
    headers: NOMINATIM_HEADERS,
    signal,
  });
  if (!res.ok) return [];
  const data = (await res.json()) as NominatimItem[];
  if (!Array.isArray(data)) return [];

  return data.map((item) => {
    const parts = item.display_name.split(',').map((p) => p.trim());
    return {
      id: `osm-${item.place_id}`,
      name: item.name || parts[0] || query,
      subtitle: parts.slice(1, 3).join(', '),
      coordinate: [parseFloat(item.lon), parseFloat(item.lat)],
    };
  });
}

/**
 * Reliable $0 Philippines landmark & address search:
 * ArcGIS World Geocoder primary + OSM Nominatim fallback.
 */
export async function searchPlaces(
  query: string,
  signal?: AbortSignal,
  biasCoord?: LngLat
): Promise<GeocodeResult[]> {
  const trimmed = query.trim();
  if (trimmed.length < 2) return [];

  try {
    const primary = await searchArcGis(trimmed, biasCoord, signal);
    if (primary.length > 0) return primary;
  } catch {
    // Fall through to Nominatim
  }

  try {
    return await searchNominatim(trimmed, signal);
  } catch {
    return [];
  }
}

export async function reverseGeocode(coord: LngLat): Promise<string | null> {
  const [lon, lat] = coord;

  // Try ArcGIS reverseGeocode first (no OkHttp User-Agent rejections)
  try {
    const res = await fetch(
      `${ARCGIS_GEOCODE_BASE}/reverseGeocode?location=${lon},${lat}&f=json`
    );
    if (res.ok) {
      const data = (await res.json()) as {
        address?: {
          Match_addr?: string;
          ShortLabel?: string;
          Neighborhood?: string;
          City?: string;
        };
      };
      const short = data.address?.ShortLabel?.trim();
      const city = data.address?.City?.trim();
      if (short && city && !short.toLowerCase().includes(city.toLowerCase())) {
        return `${short}, ${city}`;
      }
      if (short) return short;
      if (data.address?.Match_addr) return data.address.Match_addr;
    }
  } catch {
    // Fall through to Nominatim
  }

  try {
    const res = await fetch(
      `${NOMINATIM_BASE}/reverse?format=jsonv2&lat=${lat}&lon=${lon}&zoom=16`,
      { headers: NOMINATIM_HEADERS }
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
    const locality =
      data.address?.suburb || data.address?.city || data.address?.town;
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

export async function fetchOsrmRoute(
  origin: LngLat,
  destination: LngLat
): Promise<OsrmRoutePreview | null> {
  try {
    const url = `${OSRM_BASE}/route/v1/driving/${origin[0]},${origin[1]};${destination[0]},${destination[1]}?overview=full&geometries=geojson`;
    const res = await fetch(url, { headers: NOMINATIM_HEADERS });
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
