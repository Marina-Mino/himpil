import {
  distanceToZoneMeters,
  evaluateZoneTrigger,
  insertVertexAfter,
  isPointInZone,
} from '../services/geofence';
import type { CircleZone, LngLat, PolygonZone } from '../types/himpil';

describe('Offline Geofence Engine (Turf.js)', () => {
  const ayalaCircleEntry: CircleZone = {
    type: 'circle',
    center: [121.0281, 14.5491],
    radiusMeters: 450,
    trigger: 'entry',
  };

  const ayalaCircleExit: CircleZone = {
    type: 'circle',
    center: [121.0281, 14.5491],
    radiusMeters: 450,
    trigger: 'exit',
  };

  // One-sided highway polygon strictly covering EDSA southbound lane only
  const southboundPolygon: PolygonZone = {
    type: 'polygon',
    vertices: [
      [121.0270, 14.5510],
      [121.0280, 14.5510],
      [121.0280, 14.5480],
      [121.0270, 14.5480],
    ],
  };

  test('Circle entry triggers inside radius and stays disarmed outside', () => {
    const farPoint: LngLat = [121.0527, 14.6208]; // Cubao (~8km away)
    const insidePoint: LngLat = [121.0285, 14.5495]; // ~60m from Ayala

    expect(isPointInZone(farPoint, ayalaCircleEntry)).toBe(false);
    expect(distanceToZoneMeters(farPoint, ayalaCircleEntry)).toBeGreaterThan(7000);

    const farEval = evaluateZoneTrigger(farPoint, ayalaCircleEntry, false);
    expect(farEval.triggered).toBe(false);
    expect(farEval.isInside).toBe(false);

    const insideEval = evaluateZoneTrigger(insidePoint, ayalaCircleEntry, false);
    expect(insideEval.triggered).toBe(true);
    expect(insideEval.isInside).toBe(true);
    expect(insideEval.distanceToTriggerMeters).toBe(0);
  });

  test('Circle exit triggers ONLY when transitioning from inside to outside', () => {
    const insidePoint: LngLat = [121.0282, 14.5492];
    const outsidePoint: LngLat = [121.0360, 14.5560];

    // Starting outside should NOT trigger exit
    expect(evaluateZoneTrigger(outsidePoint, ayalaCircleExit, false).triggered).toBe(false);

    // Being inside should NOT trigger exit yet
    const insideEval = evaluateZoneTrigger(insidePoint, ayalaCircleExit, true);
    expect(insideEval.isInside).toBe(true);
    expect(insideEval.triggered).toBe(false);
    expect(insideEval.distanceToTriggerMeters).toBeGreaterThan(300);

    // Crossing from inside -> outside triggers exit!
    const exitEval = evaluateZoneTrigger(outsidePoint, ayalaCircleExit, true);
    expect(exitEval.isInside).toBe(false);
    expect(exitEval.triggered).toBe(true);
  });

  test('One-sided highway polygon triggers on southbound lane and ignores opposite northbound lane', () => {
    const southboundBus: LngLat = [121.0275, 14.5495];
    const northboundOppositeLane: LngLat = [121.0290, 14.5495];

    expect(isPointInZone(southboundBus, southboundPolygon)).toBe(true);
    expect(isPointInZone(northboundOppositeLane, southboundPolygon)).toBe(false);
    expect(distanceToZoneMeters(southboundBus, southboundPolygon)).toBe(0);
    expect(distanceToZoneMeters(northboundOppositeLane, southboundPolygon)).toBeGreaterThan(80);
  });

  test('insertVertexAfter inserts a new polygon point cleanly after the selected vertex', () => {
    const res = insertVertexAfter(southboundPolygon.vertices, 1);
    expect(res.vertices).toHaveLength(5);
    expect(res.newIndex).toBe(2);
  });
});
