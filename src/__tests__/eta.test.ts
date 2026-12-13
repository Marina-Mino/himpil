import {
  computeEtaMinutes,
  computeProgressPercent,
  computeSmoothedSpeedMps,
  evaluateMultiNudges,
  FALLBACK_COMMUTER_SPEED_MPS,
} from '../services/eta';
import { formatDistance, translate } from '../i18n/translations';

describe('Offline ETA, Multi-Select Nudges & Localization', () => {
  test('uses commuter fallback speed when stationary in traffic', () => {
    const speed = computeSmoothedSpeedMps([
      { speedMps: 0, timestampMs: 1000 },
      { speedMps: 0.4, timestampMs: 2000 },
    ]);
    expect(speed).toBe(FALLBACK_COMMUTER_SPEED_MPS);
  });

  test('smooths moving GPS speeds with recency weighting', () => {
    const speed = computeSmoothedSpeedMps([
      { speedMps: 5, timestampMs: 1000 },
      { speedMps: 10, timestampMs: 2000 },
    ]);
    // (5*1 + 10*2) / 3 = 8.333...
    expect(speed).toBeCloseTo(8.333, 2);
    expect(computeEtaMinutes(1000, 10)).toBeCloseTo(1.667, 2);
  });

  test('fires each selected Subtle Nudge (e.g. 2m and 5m) strictly once', () => {
    const configured: Array<1 | 2 | 3 | 4 | 5> = [2, 5];

    // At 6.2 min: nothing fires yet
    const s1 = evaluateMultiNudges(6.2, configured, [], false);
    expect(s1.newlyTriggered).toEqual([]);
    expect(s1.allFired).toEqual([]);

    // At 4.8 min: 5m nudge fires once
    const s2 = evaluateMultiNudges(4.8, configured, s1.allFired, false);
    expect(s2.newlyTriggered).toEqual([5]);
    expect(s2.allFired).toEqual([5]);

    // Still at 3.5 min: 5m does NOT fire again
    const s3 = evaluateMultiNudges(3.5, configured, s2.allFired, false);
    expect(s3.newlyTriggered).toEqual([]);
    expect(s3.allFired).toEqual([5]);

    // At 1.9 min: 2m nudge fires once
    const s4 = evaluateMultiNudges(1.9, configured, s3.allFired, false);
    expect(s4.newlyTriggered).toEqual([2]);
    expect(s4.allFired).toEqual([2, 5]);
  });

  test('computes bounded progress percentage', () => {
    expect(computeProgressPercent(2000, 500)).toBe(75);
    expect(computeProgressPercent(2000, 0)).toBe(100);
    expect(computeProgressPercent(2000, 2600)).toBe(0);
  });

  test('formats Metric and Imperial distances and translates all 5 languages', () => {
    expect(formatDistance(450, 'metric')).toBe('450 m');
    expect(formatDistance(1450, 'metric')).toBe('1.5 km');
    expect(formatDistance(300, 'imperial')).toBe('984 ft');
    expect(formatDistance(1609.344, 'imperial')).toBe('1.0 mi');

    expect(translate('en', 'startTrip')).toBe('Start Trip');
    expect(translate('tl', 'startTrip')).toBe('Simulan Biyahe');
    expect(translate('es', 'startTrip')).toBe('Iniciar viaje');
    expect(translate('zh', 'startTrip')).toBe('开始行程');
    expect(translate('hi', 'startTrip')).toBe('यात्रा शुरू करें');
  });
});
