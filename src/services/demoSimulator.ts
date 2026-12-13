import type { AlertZone, LngLat } from '../types/himpil';
import { distanceMetersBetween, getZoneCenter } from './geofence';

/**
 * Realistic EDSA Carousel southbound corridor: Cubao -> Santolan -> Ortigas -> Guadalupe -> Ayala
 */
export const EDSA_DEMO_ROUTE: LngLat[] = [
  [121.0527, 14.6208], // Araneta Cubao
  [121.0548, 14.6095], // Santolan
  [121.0566, 14.5960], // Main Ave / Crame
  [121.0564, 14.5872], // Ortigas
  [121.0537, 14.5784], // Shaw Blvd
  [121.0485, 14.5718], // Boni
  [121.0454, 14.5668], // Guadalupe Bridge
  [121.0419, 14.5612], // Estrella
  [121.0355, 14.5546], // Buendia
  [121.0281, 14.5491], // Ayala Carousel Station
];

/**
 * Builds an approach route ending right inside any destination zone
 * (uses the real EDSA Carousel corridor if near Ayala, or generates a smooth 3km approach).
 */
export function buildDemoRouteForZone(zone: AlertZone): LngLat[] {
  const dest = getZoneCenter(zone);
  const ayala: LngLat = [121.0281, 14.5491];
  if (distanceMetersBetween(dest, ayala) < 1200) {
    return [...EDSA_DEMO_ROUTE.slice(0, -1), dest];
  }

  // Build an 8-point smooth 2.8km approach from northeast into the custom zone
  const start: LngLat = [dest[0] + 0.018, dest[1] + 0.02];
  const points: LngLat[] = [];
  const steps = 8;
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const curve = Math.sin(t * Math.PI) * 0.0025;
    points.push([
      start[0] + (dest[0] - start[0]) * t + curve,
      start[1] + (dest[1] - start[1]) * t - curve * 0.5,
    ]);
  }
  return points;
}

/**
 * Interpolates a coordinate along a polyline at progress fraction t in [0, 1].
 */
export function interpolatePolyline(route: LngLat[], t: number): LngLat {
  if (route.length === 0) return [121.0281, 14.5491];
  if (route.length === 1 || t <= 0) return route[0];
  if (t >= 1) return route[route.length - 1];

  const segLengths: number[] = [];
  let total = 0;
  for (let i = 0; i < route.length - 1; i++) {
    const d = distanceMetersBetween(route[i], route[i + 1]);
    segLengths.push(d);
    total += d;
  }

  const target = total * t;
  let accum = 0;
  for (let i = 0; i < segLengths.length; i++) {
    const nextAccum = accum + segLengths[i];
    if (target <= nextAccum || i === segLengths.length - 1) {
      const localT = segLengths[i] > 0 ? (target - accum) / segLengths[i] : 0;
      const a = route[i];
      const b = route[i + 1];
      return [a[0] + (b[0] - a[0]) * localT, a[1] + (b[1] - a[1]) * localT];
    }
    accum = nextAccum;
  }

  return route[route.length - 1];
}

export interface DemoRideController {
  stop: () => void;
}

/**
 * Runs a ~15-second simulated ride along the route, emitting realistic GPS fixes
 * so pre-arrival nudges, live lockscreen notifications, and zone entry fire identically to real GPS.
 */
export function startDemoRideSimulator(
  route: LngLat[],
  onTick: (coord: LngLat, simulatedSpeedMps: number) => void,
  durationMs = 15000,
  intervalMs = 250
): DemoRideController {
  const totalSteps = Math.max(10, Math.round(durationMs / intervalMs));
  let step = 0;

  // Simulate realistic 8.5 m/s (~30 km/h) Manila bus speed for realistic 6-min -> 0-min countdown
  const simulatedSpeedMps = 12.5;

  onTick(route[0], simulatedSpeedMps);

  const timer = setInterval(() => {
    step += 1;
    const t = Math.min(1, step / totalSteps);
    const coord = interpolatePolyline(route, t);
    onTick(coord, simulatedSpeedMps);

    if (step >= totalSteps) {
      clearInterval(timer);
    }
  }, intervalMs);

  return {
    stop: () => clearInterval(timer),
  };
}
