import booleanPointInPolygon from '@turf/boolean-point-in-polygon';
import turfCircle from '@turf/circle';
import turfDistance from '@turf/distance';
import { point as turfPoint, polygon as turfPolygon } from '@turf/helpers';
import type { AlertZone, LngLat, PolygonZone } from '../types/himpil';

function closeRing(vertices: LngLat[]): LngLat[] {
  if (vertices.length < 3) return vertices;
  const first = vertices[0];
  const last = vertices[vertices.length - 1];
  if (first[0] === last[0] && first[1] === last[1]) {
    return vertices;
  }
  return [...vertices, [first[0], first[1]]];
}

/**
 * Exact distance in meters between two [lng, lat] points using Haversine (Turf.js).
 */
export function distanceMetersBetween(a: LngLat, b: LngLat): number {
  return turfDistance(turfPoint(a), turfPoint(b), { units: 'meters' });
}

/**
 * Checks whether a commuter coordinate is strictly inside a Circle or Polygon alert zone.
 * Runs 100% offline.
 */
export function isPointInZone(coord: LngLat, zone: AlertZone): boolean {
  if (zone.type === 'circle') {
    const dist = distanceMetersBetween(coord, zone.center);
    return dist <= zone.radiusMeters;
  }

  if (zone.vertices.length < 3) return false;
  const ring = closeRing(zone.vertices);
  return booleanPointInPolygon(turfPoint(coord), turfPolygon([ring]));
}

/**
 * Approximate shortest distance (meters) from a point to a line segment in local planar projection.
 */
function pointToSegmentMeters(p: LngLat, a: LngLat, b: LngLat): number {
  const cosLat = Math.cos(((a[1] + b[1]) / 2) * (Math.PI / 180));
  const mPerDegLat = 111132;
  const mPerDegLng = 111320 * cosLat;

  const px = p[0] * mPerDegLng;
  const py = p[1] * mPerDegLat;
  const ax = a[0] * mPerDegLng;
  const ay = a[1] * mPerDegLat;
  const bx = b[0] * mPerDegLng;
  const by = b[1] * mPerDegLat;

  const dx = bx - ax;
  const dy = by - ay;
  const lenSq = dx * dx + dy * dy;
  if (lenSq === 0) return Math.hypot(px - ax, py - ay);

  const t = Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / lenSq));
  const projX = ax + t * dx;
  const projY = ay + t * dy;
  return Math.hypot(px - projX, py - projY);
}

/**
 * Distance in meters from commuter to the nearest edge of the alert zone (0 if already inside).
 */
export function distanceToZoneMeters(coord: LngLat, zone: AlertZone): number {
  if (isPointInZone(coord, zone)) return 0;

  if (zone.type === 'circle') {
    const centerDist = distanceMetersBetween(coord, zone.center);
    return Math.max(0, centerDist - zone.radiusMeters);
  }

  if (zone.vertices.length < 3) {
    if (zone.vertices.length === 0) return 0;
    return distanceMetersBetween(coord, zone.vertices[0]);
  }

  const ring = closeRing(zone.vertices);
  let minDist = Number.POSITIVE_INFINITY;
  for (let i = 0; i < ring.length - 1; i++) {
    const segDist = pointToSegmentMeters(coord, ring[i], ring[i + 1]);
    if (segDist < minDist) minDist = segDist;
  }
  return Number.isFinite(minDist) ? minDist : 0;
}

/**
 * Returns the representative center point of any zone (for camera focus / routing).
 */
export function getZoneCenter(zone: AlertZone): LngLat {
  if (zone.type === 'circle') return zone.center;
  if (zone.vertices.length === 0) return [121.0281, 14.5491];
  const sum = zone.vertices.reduce(
    (acc, v) => [acc[0] + v[0], acc[1] + v[1]],
    [0, 0]
  );
  return [sum[0] / zone.vertices.length, sum[1] / zone.vertices.length];
}

export interface ZoneTriggerEvaluation {
  isInside: boolean;
  triggered: boolean;
  distanceToTriggerMeters: number;
}

/**
 * Evaluates arrival trigger supporting:
 * - Circle (Entry): triggers when entering the circle
 * - Circle (Exit): triggers when transitioning from inside -> outside
 * - Polygon: triggers when entering the polygon
 */
export function evaluateZoneTrigger(
  coord: LngLat,
  zone: AlertZone,
  wasInsidePreviously: boolean
): ZoneTriggerEvaluation {
  const isInside = isPointInZone(coord, zone);

  if (zone.type === 'circle' && zone.trigger === 'exit') {
    const triggered = wasInsidePreviously && !isInside;
    const centerDist = distanceMetersBetween(coord, zone.center);
    const distanceToEdge = isInside
      ? Math.max(0, zone.radiusMeters - centerDist)
      : 0;
    return {
      isInside,
      triggered,
      distanceToTriggerMeters: distanceToEdge,
    };
  }

  return {
    isInside,
    triggered: isInside,
    distanceToTriggerMeters: isInside ? 0 : distanceToZoneMeters(coord, zone),
  };
}

/**
 * Generates GeoJSON FeatureCollection for MapLibre GeoJSONSource rendering.
 */
export function generateZoneGeoJSON(zone: AlertZone): GeoJSON.FeatureCollection {
  if (zone.type === 'circle') {
    const poly = turfCircle(zone.center, zone.radiusMeters / 1000, {
      steps: 64,
      units: 'kilometers',
    });
    return {
      type: 'FeatureCollection',
      features: [poly],
    };
  }

  if (zone.vertices.length < 3) {
    return { type: 'FeatureCollection', features: [] };
  }

  return {
    type: 'FeatureCollection',
    features: [turfPolygon([closeRing(zone.vertices)])],
  };
}

/**
 * Builds a default 4-corner polygon around a given map center (~300m box).
 */
export function createDefaultPolygonAround(center: LngLat): PolygonZone {
  const dLng = 0.0024;
  const dLat = 0.002;
  return {
    type: 'polygon',
    vertices: [
      [center[0] - dLng, center[1] + dLat],
      [center[0] + dLng, center[1] + dLat],
      [center[0] + dLng, center[1] - dLat],
      [center[0] - dLng, center[1] - dLat],
    ],
  };
}

/**
 * Finds the index of an existing polygon vertex within thresholdMeters of tappedCoord.
 */
export function findNearestVertexIndex(
  tappedCoord: LngLat,
  vertices: LngLat[],
  thresholdMeters = 120
): number {
  let bestIdx = -1;
  let bestDist = thresholdMeters;
  for (let i = 0; i < vertices.length; i++) {
    const d = distanceMetersBetween(tappedCoord, vertices[i]);
    if (d <= bestDist) {
      bestDist = d;
      bestIdx = i;
    }
  }
  return bestIdx;
}

/**
 * Inserts a new vertex slightly offset from the midpoint between selectedIndex and the next vertex.
 */
export function insertVertexAfter(
  vertices: LngLat[],
  selectedIndex: number
): { vertices: LngLat[]; newIndex: number } {
  if (vertices.length < 3) {
    return { vertices, newIndex: selectedIndex };
  }
  const safeIdx = Math.max(0, Math.min(vertices.length - 1, selectedIndex));
  const nextIdx = (safeIdx + 1) % vertices.length;
  const a = vertices[safeIdx];
  const b = vertices[nextIdx];
  const midpoint: LngLat = [(a[0] + b[0]) / 2 + 0.0005, (a[1] + b[1]) / 2 + 0.0004];
  const next = [...vertices];
  next.splice(safeIdx + 1, 0, midpoint);
  return { vertices: next, newIndex: safeIdx + 1 };
}
