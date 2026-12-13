import AsyncStorage from '@react-native-async-storage/async-storage';
import type {
  AlarmPreferences,
  AppSettings,
  RecentPlace,
  SavedStop,
} from '../types/himpil';

const KEYS = {
  SAVED_STOPS: '@himpil/saved_stops_v2',
  ALARM_PREFS: '@himpil/alarm_prefs_v2',
  APP_SETTINGS: '@himpil/app_settings_v2',
  RECENT_PLACES: '@himpil/recent_places_v1',
} as const;

export const DEFAULT_ALARM_PREFS: AlarmPreferences = {
  notifyStyle: 'live',
  vibrateDuration: '10s',
  vibrateSlideToStop: true,
  soundId: 'pulse',
  volume: 80,
  disconnectBehavior: 'vibrate',
  gradualFadeIn: true,
  vibrateWithAlarm: true,
};

export const DEFAULT_APP_SETTINGS: AppSettings = {
  theme: 'light',
  colorblind: 'off',
  language: 'en',
  units: 'metric',
  demoMode: true,
  keepAwake: true,
};

export const SEED_SAVED_STOPS: SavedStop[] = [
  {
    id: 'seed-ayala',
    name: 'Ayala Carousel Station',
    accentColor: '#58C456',
    icon: 'transit',
    zone: {
      type: 'circle',
      center: [121.0281, 14.5491],
      radiusMeters: 450,
      trigger: 'entry',
    },
    alertMode: 'alarm',
    playOn: 'earphones',
    nudges: [2, 5],
    createdAt: 1700000001000,
  },
  {
    id: 'seed-up-diliman',
    name: 'UP Diliman Philcoa',
    accentColor: '#F5B82E',
    icon: 'school',
    zone: {
      type: 'polygon',
      vertices: [
        [121.0522, 14.6562],
        [121.0578, 14.6568],
        [121.0589, 14.6524],
        [121.0531, 14.6518],
      ],
    },
    alertMode: 'vibrate',
    playOn: 'earphones',
    nudges: [3],
    createdAt: 1700000002000,
  },
  {
    id: 'seed-cubao',
    name: 'Home · Cubao',
    accentColor: '#7C4DFF',
    icon: 'home',
    zone: {
      type: 'circle',
      center: [121.0527, 14.6208],
      radiusMeters: 300,
      trigger: 'entry',
    },
    alertMode: 'alarm',
    playOn: 'earphones',
    nudges: [1, 3],
    createdAt: 1700000003000,
  },
];

export async function loadSavedStops(): Promise<SavedStop[]> {
  try {
    const raw = await AsyncStorage.getItem(KEYS.SAVED_STOPS);
    if (!raw) {
      await AsyncStorage.setItem(KEYS.SAVED_STOPS, JSON.stringify(SEED_SAVED_STOPS));
      return SEED_SAVED_STOPS;
    }
    const parsed = JSON.parse(raw) as SavedStop[];
    return Array.isArray(parsed) ? parsed : SEED_SAVED_STOPS;
  } catch {
    return SEED_SAVED_STOPS;
  }
}

export async function persistSavedStops(stops: SavedStop[]): Promise<void> {
  try {
    await AsyncStorage.setItem(KEYS.SAVED_STOPS, JSON.stringify(stops));
  } catch {
    // Non-fatal storage error
  }
}

export async function loadAlarmPreferences(): Promise<AlarmPreferences> {
  try {
    const raw = await AsyncStorage.getItem(KEYS.ALARM_PREFS);
    if (!raw) return DEFAULT_ALARM_PREFS;
    return { ...DEFAULT_ALARM_PREFS, ...(JSON.parse(raw) as Partial<AlarmPreferences>) };
  } catch {
    return DEFAULT_ALARM_PREFS;
  }
}

export async function persistAlarmPreferences(prefs: AlarmPreferences): Promise<void> {
  try {
    await AsyncStorage.setItem(KEYS.ALARM_PREFS, JSON.stringify(prefs));
  } catch {
    // Non-fatal
  }
}

export async function loadAppSettings(): Promise<AppSettings> {
  try {
    const raw = await AsyncStorage.getItem(KEYS.APP_SETTINGS);
    if (!raw) return DEFAULT_APP_SETTINGS;
    return { ...DEFAULT_APP_SETTINGS, ...(JSON.parse(raw) as Partial<AppSettings>) };
  } catch {
    return DEFAULT_APP_SETTINGS;
  }
}

export async function persistAppSettings(settings: AppSettings): Promise<void> {
  try {
    await AsyncStorage.setItem(KEYS.APP_SETTINGS, JSON.stringify(settings));
  } catch {
    // Non-fatal
  }
}

export async function loadRecentPlaces(): Promise<RecentPlace[]> {
  try {
    const raw = await AsyncStorage.getItem(KEYS.RECENT_PLACES);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as RecentPlace[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export async function persistRecentPlaces(
  places: RecentPlace[]
): Promise<void> {
  try {
    await AsyncStorage.setItem(KEYS.RECENT_PLACES, JSON.stringify(places));
  } catch {
    // Non-fatal
  }
}
