import * as Location from 'expo-location';
import * as TaskManager from 'expo-task-manager';
import type { LngLat } from '../types/himpil';

export const HIMPIL_LOCATION_TASK = 'HIMPIL_BACKGROUND_LOCATION_TASK';

export interface LocationFix {
  coordinate: LngLat;
  speedMps: number;
  timestampMs: number;
}

type LocationListener = (fix: LocationFix) => void;
const listeners = new Set<LocationListener>();

export function subscribeLocationFixes(listener: LocationListener): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

function emitFix(fix: LocationFix) {
  listeners.forEach((fn) => fn(fix));
}

// Register Expo background task once at module load
if (!TaskManager.isTaskDefined(HIMPIL_LOCATION_TASK)) {
  TaskManager.defineTask(HIMPIL_LOCATION_TASK, async ({ data, error }) => {
    if (error || !data) return;
    const payload = data as { locations?: Location.LocationObject[] };
    const latest = payload.locations?.[payload.locations.length - 1];
    if (!latest) return;
    emitFix({
      coordinate: [latest.coords.longitude, latest.coords.latitude],
      speedMps: Math.max(0, latest.coords.speed ?? 0),
      timestampMs: latest.timestamp,
    });
  });
}

let fgSub: Location.LocationSubscription | null = null;

export async function requestLocationPermissions(): Promise<{
  foreground: boolean;
  background: boolean;
}> {
  const fg = await Location.requestForegroundPermissionsAsync();
  if (fg.status !== 'granted') {
    return { foreground: false, background: false };
  }
  const bg = await Location.requestBackgroundPermissionsAsync();
  return {
    foreground: true,
    background: bg.status === 'granted',
  };
}

export async function getCurrentCoordinate(): Promise<LngLat | null> {
  try {
    const fg = await Location.getForegroundPermissionsAsync();
    if (fg.status !== 'granted') {
      const req = await Location.requestForegroundPermissionsAsync();
      if (req.status !== 'granted') return null;
    }
    const loc = await Location.getCurrentPositionAsync({
      accuracy: Location.Accuracy.Balanced,
    });
    return [loc.coords.longitude, loc.coords.latitude];
  } catch {
    return null;
  }
}

export async function startTripLocationTracking(): Promise<boolean> {
  const perms = await requestLocationPermissions();
  if (!perms.foreground) return false;

  // Foreground watcher ensures crisp 2-second updates while screen is open
  if (fgSub) {
    fgSub.remove();
    fgSub = null;
  }
  fgSub = await Location.watchPositionAsync(
    {
      accuracy: Location.Accuracy.High,
      timeInterval: 2000,
      distanceInterval: 10,
    },
    (loc) => {
      emitFix({
        coordinate: [loc.coords.longitude, loc.coords.latitude],
        speedMps: Math.max(0, loc.coords.speed ?? 0),
        timestampMs: loc.timestamp,
      });
    }
  );

  // Background updates keep GPS alive when commuter locks phone to sleep
  if (perms.background) {
    const started = await Location.hasStartedLocationUpdatesAsync(
      HIMPIL_LOCATION_TASK
    ).catch(() => false);
    if (!started) {
      await Location.startLocationUpdatesAsync(HIMPIL_LOCATION_TASK, {
        accuracy: Location.Accuracy.High,
        timeInterval: 3000,
        distanceInterval: 15,
        pausesUpdatesAutomatically: false,
        foregroundService: {
          notificationTitle: 'Himpil',
          notificationBody: 'Monitoring your stop in the background',
          notificationColor: '#58C456',
        },
      }).catch(() => {});
    }
  }

  return true;
}

export async function stopTripLocationTracking(): Promise<void> {
  if (fgSub) {
    fgSub.remove();
    fgSub = null;
  }
  const started = await Location.hasStartedLocationUpdatesAsync(
    HIMPIL_LOCATION_TASK
  ).catch(() => false);
  if (started) {
    await Location.stopLocationUpdatesAsync(HIMPIL_LOCATION_TASK).catch(
      () => {}
    );
  }
}
