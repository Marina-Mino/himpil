import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import {
  addAudioRouteListener,
  getAudioRouteState,
  type AudioRouteState,
} from '../../modules/audio-route';
import { formatDistance, formatNudgesLabel } from '../i18n/translations';
import {
  executeArrivalAlert,
  resolveArrivalDecision,
  resolveMidRideDisconnectDecision,
  stopActiveAlert,
  triggerMidRideDisconnectWarning,
  triggerSubtleNudgeHaptic,
} from '../services/alertController';
import {
  buildDemoRouteForZone,
  startDemoRideSimulator,
  type DemoRideController,
} from '../services/demoSimulator';
import {
  computeEtaMinutes,
  computeProgressPercent,
  computeSmoothedSpeedMps,
  evaluateMultiNudges,
  type SpeedSample,
} from '../services/eta';
import { fetchOsrmRoute, reverseGeocode } from '../services/geocoding';
import {
  distanceToZoneMeters,
  evaluateZoneTrigger,
  getZoneCenter,
  isPointInZone,
} from '../services/geofence';
import {
  getCurrentCoordinate,
  startTripLocationTracking,
  stopTripLocationTracking,
  subscribeLocationFixes,
} from '../services/locationTask';
import {
  clearLockscreenTripNotification,
  registerStopActionHandler,
  showHeadsUpAlertNotification,
  updateLockscreenTripNotification,
} from '../services/lockscreenNotification';
import {
  DEFAULT_ALARM_PREFS,
  DEFAULT_APP_SETTINGS,
  loadAlarmPreferences,
  loadAppSettings,
  loadRecentPlaces,
  loadSavedStops,
  persistAlarmPreferences,
  persistAppSettings,
  persistRecentPlaces,
  persistSavedStops,
} from '../storage/persistence';
import { CUBAO_START_LNG_LAT } from '../theme/mapStyle';
import type {
  AlarmPreferences,
  AppSettings,
  AppView,
  LngLat,
  MainTab,
  RecentPlace,
  SavedStop,
  TripConfig,
  TripSnapshot,
} from '../types/himpil';

export interface HimpilStoreValue {
  view: AppView;
  activeTab: MainTab;
  navigateTab: (tab: MainTab) => void;
  openSetup: (stop?: SavedStop | null) => void;
  openTripView: () => void;
  editingStop: SavedStop | null | undefined;

  savedStops: SavedStop[];
  saveStop: (stop: SavedStop) => void;
  deleteStop: (id: string) => void;

  recentPlaces: RecentPlace[];
  addRecentPlace: (name: string, coordinate: LngLat) => void;

  alarmPrefs: AlarmPreferences;
  updateAlarmPrefs: (patch: Partial<AlarmPreferences>) => void;

  settings: AppSettings;
  updateSettings: (patch: Partial<AppSettings>) => void;

  audioRoute: AudioRouteState;
  currentLocation: LngLat;
  currentLocationLabel: string;

  activeTripConfig: TripConfig | null;
  tripSnapshot: TripSnapshot;
  showWakeOverlay: boolean;
  startTrip: (config: TripConfig) => Promise<void>;
  stopTrip: () => Promise<void>;
  dismissWakeOverlay: () => void;
}

const INITIAL_SNAPSHOT: TripSnapshot = {
  phase: 'idle',
  currentPosition: null,
  routeCoords: [],
  distanceMeters: null,
  initialDistanceMeters: null,
  etaMinutes: null,
  speedMps: 0,
  progressPercent: 0,
  firedNudges: [],
  wasInsideZone: false,
  earbudsConnected: false,
  earbudRouteLabel: 'Speaker',
  disconnectedMidRide: false,
  activeOutputLabel: 'Earphones',
};

const HimpilStoreContext = createContext<HimpilStoreValue | null>(null);

export function HimpilStoreProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const [view, setView] = useState<AppView>('home');
  const [activeTab, setActiveTab] = useState<MainTab>('home');
  const [editingStop, setEditingStop] = useState<SavedStop | null | undefined>(
    undefined
  );

  const [savedStops, setSavedStops] = useState<SavedStop[]>([]);
  const [recentPlaces, setRecentPlaces] = useState<RecentPlace[]>([]);
  const [alarmPrefs, setAlarmPrefs] =
    useState<AlarmPreferences>(DEFAULT_ALARM_PREFS);
  const [settings, setSettings] = useState<AppSettings>(DEFAULT_APP_SETTINGS);

  const [audioRoute, setAudioRoute] = useState<AudioRouteState>(() =>
    getAudioRouteState()
  );
  const [currentLocation, setCurrentLocation] =
    useState<LngLat>(CUBAO_START_LNG_LAT);
  const [currentLocationLabel, setCurrentLocationLabel] = useState(
    'Araneta Cubao, Quezon City'
  );

  const [activeTripConfig, setActiveTripConfig] = useState<TripConfig | null>(
    null
  );
  const [tripSnapshot, setTripSnapshot] = useState<TripSnapshot>({
    ...INITIAL_SNAPSHOT,
    earbudsConnected: audioRoute.connected,
    earbudRouteLabel: audioRoute.deviceName ?? audioRoute.routeType,
  });
  const [showWakeOverlay, setShowWakeOverlay] = useState(false);

  const tripConfigRef = useRef<TripConfig | null>(null);
  const snapshotRef = useRef<TripSnapshot>(tripSnapshot);
  const alarmPrefsRef = useRef<AlarmPreferences>(alarmPrefs);
  const settingsRef = useRef<AppSettings>(settings);
  const audioRouteRef = useRef<AudioRouteState>(audioRoute);
  const speedSamplesRef = useRef<SpeedSample[]>([]);
  const demoCtrlRef = useRef<DemoRideController | null>(null);

  alarmPrefsRef.current = alarmPrefs;
  settingsRef.current = settings;
  audioRouteRef.current = audioRoute;
  snapshotRef.current = tripSnapshot;

  // Hydrate persisted state + initial GPS coordinate
  useEffect(() => {
    Promise.all([
      loadSavedStops(),
      loadRecentPlaces(),
      loadAlarmPreferences(),
      loadAppSettings(),
    ]).then(([stops, recents, prefs, appSet]) => {
      setSavedStops(stops);
      setRecentPlaces(recents);
      setAlarmPrefs(prefs);
      setSettings(appSet);
    });

    getCurrentCoordinate().then((coord) => {
      if (!coord) return;
      setCurrentLocation(coord);
      reverseGeocode(coord).then((label) => {
        if (label) setCurrentLocationLabel(label);
      });
    });
  }, []);

  const stopTrip = useCallback(async () => {
    demoCtrlRef.current?.stop();
    demoCtrlRef.current = null;
    tripConfigRef.current = null;
    speedSamplesRef.current = [];
    stopActiveAlert();
    await stopTripLocationTracking();
    await clearLockscreenTripNotification();
    setActiveTripConfig(null);
    setShowWakeOverlay(false);
    setTripSnapshot((prev) => ({
      ...INITIAL_SNAPSHOT,
      earbudsConnected: prev.earbudsConnected,
      earbudRouteLabel: prev.earbudRouteLabel,
    }));
    setView('home');
    setActiveTab('home');
  }, []);

  useEffect(() => {
    registerStopActionHandler(() => {
      stopTrip();
    });
  }, [stopTrip]);

  // Live Android AudioManager earphone route listener
  useEffect(() => {
    const sub = addAudioRouteListener((next) => {
      const prev = audioRouteRef.current;
      audioRouteRef.current = next;
      setAudioRoute(next);

      const cfg = tripConfigRef.current;
      const snap = snapshotRef.current;

      // Detect mid-ride earphone disconnect while trip is active
      if (
        cfg &&
        snap.phase !== 'idle' &&
        snap.phase !== 'arrived' &&
        prev.connected &&
        !next.connected
      ) {
        const disc = resolveMidRideDisconnectDecision(
          cfg.playOn,
          alarmPrefsRef.current.disconnectBehavior
        );
        if (disc.shouldWarnVibrate) {
          triggerMidRideDisconnectWarning();
        }
        setTripSnapshot((s) => ({
          ...s,
          earbudsConnected: false,
          earbudRouteLabel: 'Speaker',
          disconnectedMidRide: true,
          activeOutputLabel: disc.newOutputLabel,
        }));
      } else {
        setTripSnapshot((s) => ({
          ...s,
          earbudsConnected: next.connected,
          earbudRouteLabel: next.deviceName ?? next.routeType,
        }));
      }
    });
    return () => sub.remove();
  }, []);

  // Process every incoming GPS or Demo Ride coordinate fix
  const handlePositionFix = useCallback(
    (coord: LngLat, speedMps: number) => {
      const cfg = tripConfigRef.current;
      if (!cfg) return;
      const prevSnap = snapshotRef.current;
      if (prevSnap.phase === 'arrived') return;

      speedSamplesRef.current = [
        ...speedSamplesRef.current.slice(-5),
        { speedMps, timestampMs: Date.now() },
      ];
      const smoothedSpeed = computeSmoothedSpeedMps(speedSamplesRef.current);

      const evalZone = evaluateZoneTrigger(
        coord,
        cfg.zone,
        prevSnap.wasInsideZone
      );
      const initialDist =
        prevSnap.initialDistanceMeters ??
        Math.max(100, evalZone.distanceToTriggerMeters);
      const eta = computeEtaMinutes(
        evalZone.distanceToTriggerMeters,
        smoothedSpeed
      );
      const progress = computeProgressPercent(
        initialDist,
        evalZone.distanceToTriggerMeters
      );

      // Multi-select Subtle Nudges (1-5 min)
      const nudgeResult = evaluateMultiNudges(
        eta,
        cfg.nudges,
        prevSnap.firedNudges,
        evalZone.triggered
      );
      if (nudgeResult.newlyTriggered.length > 0) {
        triggerSubtleNudgeHaptic();
        const latestMin = nudgeResult.newlyTriggered[0];
        showHeadsUpAlertNotification(
          cfg.destinationName,
          `${latestMin} min away`
        );
      }

      const routeLabel =
        cfg.playOn === 'speaker'
          ? 'Speaker'
          : audioRouteRef.current.connected
            ? 'Earphones'
            : 'Vibration safe';

      const nextPhase = evalZone.triggered
        ? 'arrived'
        : nudgeResult.allFired.length > 0
          ? 'pre_arrival'
          : 'armed';

      const nextSnap: TripSnapshot = {
        ...prevSnap,
        phase: nextPhase,
        currentPosition: coord,
        distanceMeters: evalZone.distanceToTriggerMeters,
        initialDistanceMeters: initialDist,
        etaMinutes: eta,
        speedMps: smoothedSpeed,
        progressPercent: evalZone.triggered ? 100 : progress,
        firedNudges: nudgeResult.allFired,
        wasInsideZone: evalZone.isInside,
        earbudsConnected: audioRouteRef.current.connected,
        earbudRouteLabel:
          audioRouteRef.current.deviceName ?? audioRouteRef.current.routeType,
        activeOutputLabel: routeLabel,
      };

      snapshotRef.current = nextSnap;
      setTripSnapshot(nextSnap);

      // Sync Android Lockscreen Ongoing Notification
      updateLockscreenTripNotification({
        destinationName: cfg.destinationName,
        etaLabel: evalZone.triggered
          ? 'Arrived'
          : `${Math.max(1, Math.ceil(eta))} min`,
        distanceLabel: formatDistance(
          evalZone.distanceToTriggerMeters,
          settingsRef.current.units
        ),
        outputLabel: routeLabel,
        nudgeLabel: formatNudgesLabel(cfg.nudges),
        progressPercent: nextSnap.progressPercent,
        notifyStyle: alarmPrefsRef.current.notifyStyle,
      });

      if (evalZone.triggered) {
        demoCtrlRef.current?.stop();
        demoCtrlRef.current = null;
        const decision = resolveArrivalDecision({
          alertMode: cfg.alertMode,
          playOn: cfg.playOn,
          earbudsConnected: audioRouteRef.current.connected,
          disconnectBehavior: alarmPrefsRef.current.disconnectBehavior,
          vibrateSlideToStop: alarmPrefsRef.current.vibrateSlideToStop,
          vibrateWithAlarm: alarmPrefsRef.current.vibrateWithAlarm,
        });

        setTripSnapshot((s) => ({
          ...s,
          activeOutputLabel: decision.outputLabel,
        }));

        showHeadsUpAlertNotification(
          cfg.destinationName,
          `Arrived · ${decision.outputLabel}`
        );
        executeArrivalAlert(decision, alarmPrefsRef.current);

        if (decision.showWakeOverlay) {
          setShowWakeOverlay(true);
        }
      }
    },
    []
  );

  // Subscribe to real GPS background/foreground location fixes
  useEffect(() => {
    return subscribeLocationFixes((fix) => {
      setCurrentLocation(fix.coordinate);
      if (tripConfigRef.current && !tripConfigRef.current.isDemoMode) {
        handlePositionFix(fix.coordinate, fix.speedMps);
      }
    });
  }, [handlePositionFix]);

  const startTrip = useCallback(
    async (config: TripConfig) => {
      demoCtrlRef.current?.stop();
      demoCtrlRef.current = null;
      stopActiveAlert();
      speedSamplesRef.current = [];
      setShowWakeOverlay(false);

      const useDemo = config.isDemoMode || settingsRef.current.demoMode;
      const effectiveConfig: TripConfig = { ...config, isDemoMode: useDemo };
      tripConfigRef.current = effectiveConfig;
      setActiveTripConfig(effectiveConfig);

      const destCenter = getZoneCenter(effectiveConfig.zone);
      let routeCoords: LngLat[] = [];
      let startPos = currentLocation;

      if (useDemo) {
        routeCoords = buildDemoRouteForZone(effectiveConfig.zone);
        startPos = routeCoords[0];
      } else {
        const osrm = await fetchOsrmRoute(currentLocation, destCenter);
        routeCoords = osrm?.coordinates ?? [currentLocation, destCenter];
      }

      const initDist = distanceToZoneMeters(startPos, effectiveConfig.zone);
      const initInside = isPointInZone(startPos, effectiveConfig.zone);

      const baseSnap: TripSnapshot = {
        ...INITIAL_SNAPSHOT,
        phase: 'armed',
        currentPosition: startPos,
        routeCoords,
        distanceMeters: initDist,
        initialDistanceMeters: Math.max(100, initDist),
        etaMinutes: computeEtaMinutes(initDist, 6.5),
        progressPercent: 0,
        wasInsideZone: initInside,
        earbudsConnected: audioRouteRef.current.connected,
        earbudRouteLabel:
          audioRouteRef.current.deviceName ?? audioRouteRef.current.routeType,
        activeOutputLabel:
          effectiveConfig.playOn === 'speaker'
            ? 'Speaker'
            : audioRouteRef.current.connected
              ? 'Earphones'
              : 'Vibration safe',
      };

      snapshotRef.current = baseSnap;
      setTripSnapshot(baseSnap);
      setView('trip');

      if (useDemo) {
        demoCtrlRef.current = startDemoRideSimulator(
          routeCoords,
          (coord, spd) => handlePositionFix(coord, spd),
          15000,
          250
        );
      } else {
        await startTripLocationTracking();
        handlePositionFix(startPos, 0);
      }
    },
    [currentLocation, handlePositionFix]
  );

  const navigateTab = useCallback((tab: MainTab) => {
    setActiveTab(tab);
    setView(tab);
  }, []);

  const openSetup = useCallback((stop?: SavedStop | null) => {
    setEditingStop(stop);
    setView('setup');
  }, []);

  const openTripView = useCallback(() => {
    if (tripConfigRef.current) setView('trip');
  }, []);

  const saveStop = useCallback((stop: SavedStop) => {
    setSavedStops((prev) => {
      const idx = prev.findIndex(
        (s) =>
          s.id === stop.id ||
          s.name.trim().toLowerCase() === stop.name.trim().toLowerCase()
      );
      const next =
        idx >= 0
          ? prev.map((item, i) => (i === idx ? stop : item))
          : [stop, ...prev];
      persistSavedStops(next);
      return next;
    });
  }, []);

  const deleteStop = useCallback((id: string) => {
    setSavedStops((prev) => {
      const next = prev.filter((s) => s.id !== id);
      persistSavedStops(next);
      return next;
    });
  }, []);

  const addRecentPlace = useCallback((name: string, coordinate: LngLat) => {
    const clean = name.trim();
    if (!clean) return;
    setRecentPlaces((prev) => {
      const filtered = prev.filter(
        (r) => r.name.trim().toLowerCase() !== clean.toLowerCase()
      );
      const next: RecentPlace[] = [
        {
          id: `recent-${Date.now()}`,
          name: clean,
          coordinate,
          timestamp: Date.now(),
        },
        ...filtered,
      ].slice(0, 6);
      persistRecentPlaces(next);
      return next;
    });
  }, []);

  const updateAlarmPrefs = useCallback((patch: Partial<AlarmPreferences>) => {
    setAlarmPrefs((prev) => {
      const next = { ...prev, ...patch };
      persistAlarmPreferences(next);
      return next;
    });
  }, []);

  const updateSettings = useCallback((patch: Partial<AppSettings>) => {
    setSettings((prev) => {
      const next = { ...prev, ...patch };
      persistAppSettings(next);
      return next;
    });
  }, []);

  const dismissWakeOverlay = useCallback(() => {
    stopTrip();
  }, [stopTrip]);

  const value = useMemo<HimpilStoreValue>(
    () => ({
      view,
      activeTab,
      navigateTab,
      openSetup,
      openTripView,
      editingStop,
      savedStops,
      saveStop,
      deleteStop,
      recentPlaces,
      addRecentPlace,
      alarmPrefs,
      updateAlarmPrefs,
      settings,
      updateSettings,
      audioRoute,
      currentLocation,
      currentLocationLabel,
      activeTripConfig,
      tripSnapshot,
      showWakeOverlay,
      startTrip,
      stopTrip,
      dismissWakeOverlay,
    }),
    [
      view,
      activeTab,
      navigateTab,
      openSetup,
      openTripView,
      editingStop,
      savedStops,
      saveStop,
      deleteStop,
      recentPlaces,
      addRecentPlace,
      alarmPrefs,
      updateAlarmPrefs,
      settings,
      updateSettings,
      audioRoute,
      currentLocation,
      currentLocationLabel,
      activeTripConfig,
      tripSnapshot,
      showWakeOverlay,
      startTrip,
      stopTrip,
      dismissWakeOverlay,
    ]
  );

  return (
    <HimpilStoreContext.Provider value={value}>
      {children}
    </HimpilStoreContext.Provider>
  );
}

export function useHimpilStore(): HimpilStoreValue {
  const ctx = useContext(HimpilStoreContext);
  if (!ctx) {
    throw new Error('useHimpilStore must be used inside HimpilStoreProvider');
  }
  return ctx;
}
