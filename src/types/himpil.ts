import type { ColorblindMode, ThemeMode } from '../theme/tokens';

export type LngLat = [number, number]; // [longitude, latitude]

export type AlertMode = 'notify' | 'vibrate' | 'alarm';
export type PlayOnTarget = 'earphones' | 'speaker';
export type CircleTrigger = 'entry' | 'exit';
export type NudgeMinute = 1 | 2 | 3 | 4 | 5;

export type NotifyStyle = 'banner' | 'live' | 'minimal';
export type VibrateDuration = '3s' | '10s' | '30s' | 'loop';
export type AlarmSoundId = 'pulse' | 'chime' | 'bell' | 'radar' | 'deep';
export type DisconnectBehavior = 'vibrate' | 'warn_silent' | 'soft_speaker';

export type LanguageCode = 'en' | 'tl' | 'es' | 'zh' | 'hi';
export type DistanceUnit = 'metric' | 'imperial';

export interface CircleZone {
  type: 'circle';
  center: LngLat;
  radiusMeters: number; // 150 - 2000
  trigger: CircleTrigger;
}

export interface PolygonZone {
  type: 'polygon';
  /** Unclosed vertex list (>= 3 points). */
  vertices: LngLat[];
}

export type AlertZone = CircleZone | PolygonZone;

export type StopIconType = 'transit' | 'home' | 'work' | 'school' | 'pin';

export interface SavedStop {
  id: string;
  name: string;
  accentColor: string;
  icon: StopIconType;
  zone: AlertZone;
  alertMode: AlertMode;
  playOn: PlayOnTarget;
  nudges: NudgeMinute[];
  createdAt: number;
}

export interface AlarmPreferences {
  notifyStyle: NotifyStyle;
  vibrateDuration: VibrateDuration;
  vibrateSlideToStop: boolean;
  soundId: AlarmSoundId;
  volume: number; // 10 - 100
  disconnectBehavior: DisconnectBehavior;
  gradualFadeIn: boolean;
  vibrateWithAlarm: boolean;
}

export interface AppSettings {
  theme: ThemeMode;
  colorblind: ColorblindMode;
  language: LanguageCode;
  units: DistanceUnit;
  demoMode: boolean;
  keepAwake: boolean;
}

export type TripPhase = 'idle' | 'armed' | 'pre_arrival' | 'arrived';

export interface TripConfig {
  stopId?: string;
  destinationName: string;
  zone: AlertZone;
  alertMode: AlertMode;
  playOn: PlayOnTarget;
  nudges: NudgeMinute[];
  isDemoMode: boolean;
}

export interface TripSnapshot {
  phase: TripPhase;
  currentPosition: LngLat | null;
  routeCoords: LngLat[];
  distanceMeters: number | null;
  initialDistanceMeters: number | null;
  etaMinutes: number | null;
  speedMps: number;
  progressPercent: number; // 0..100
  firedNudges: NudgeMinute[];
  wasInsideZone: boolean;
  earbudsConnected: boolean;
  earbudRouteLabel: string;
  disconnectedMidRide: boolean;
  activeOutputLabel: string;
}

export type MainTab = 'home' | 'stops' | 'alarms' | 'settings';
export type AppView = MainTab | 'setup' | 'trip';

export type MilestoneStatus = 'completed' | 'in_progress' | 'upcoming';

export interface TripMilestone {
  id: string;
  title: string;
  subtitle: string;
  trailingText: string;
  status: MilestoneStatus;
}

export interface GeocodeResult {
  id: string;
  name: string;
  subtitle: string;
  coordinate: LngLat;
}

export interface RecentPlace {
  id: string;
  name: string;
  coordinate: LngLat;
  timestamp: number;
}
