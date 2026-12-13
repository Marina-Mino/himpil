import {
  ArrowRight,
  Check,
  ChevronDown,
  ChevronLeft,
  Clock,
  Heart,
  MapPin,
  Move,
  Search,
  Unplug,
  Volume2,
  X,
} from 'lucide-react-native';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Keyboard,
  Modal,
  PanResponder,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { HimpilMap } from '../components/map/HimpilMap';
import { HimpilSlider } from '../components/ui/HimpilSlider';
import { SlidingSegmentedControl } from '../components/ui/SlidingSegmentedControl';
import { formatNudgesLabel } from '../i18n/translations';
import { reverseGeocode, searchPlaces } from '../services/geocoding';
import {
  createDefaultPolygonAround,
  getZoneCenter,
  insertVertexAfter,
} from '../services/geofence';
import { useHimpilStore } from '../state/HimpilStore';
import { DEFAULT_CENTER_LNG_LAT } from '../theme/mapStyle';
import { useHimpilTheme } from '../theme/ThemeContext';
import { fonts, radii, shadows, spacing } from '../theme/tokens';
import type {
  AlertMode,
  AlertZone,
  CircleTrigger,
  GeocodeResult,
  LngLat,
  NudgeMinute,
  PlayOnTarget,
  RecentPlace,
  SavedStop,
} from '../types/himpil';

const STOP_COLORS = ['#58C456', '#F5B82E', '#7C4DFF', '#3B82F6', '#F43F5E'];
const NUDGE_OPTIONS: Array<0 | NudgeMinute> = [0, 1, 2, 3, 4, 5];

/**
 * Screen 2: Map & Alarm Setup
 * - Real live PH landmark search (ArcGIS World Geocoder + Nominatim fallback)
 * - Clean Saved & Recents dropdown showing place names only
 * - Pink-red Save Heart toggles both Save AND Unsave cleanly
 * - Polygon vertex editing supports BOTH direct dragging (draggable ViewAnnotation)
 *   AND 1-tap Move mode ('Move' -> tap anywhere on map) + '+ Add' + 'Delete'
 */
export function MapAlarmScreen() {
  const { palette, t, formatDist, playTapFeedback } = useHimpilTheme();
  const insets = useSafeAreaInsets();
  const {
    editingStop,
    savedStops,
    recentPlaces,
    audioRoute,
    currentLocation,
    navigateTab,
    saveStop,
    deleteStop,
    addRecentPlace,
    startTrip,
    settings,
  } = useHimpilStore();

  const initialStop = editingStop === undefined ? savedStops[0] : editingStop;

  const [stopId, setStopId] = useState<string | null>(initialStop?.id ?? null);
  const [name, setName] = useState<string>(
    initialStop?.name ?? 'Ayala Carousel Station'
  );
  const [accentColor, setAccentColor] = useState<string>(
    initialStop?.accentColor ?? '#58C456'
  );
  const [zone, setZone] = useState<AlertZone>(
    initialStop?.zone ?? {
      type: 'circle',
      center: DEFAULT_CENTER_LNG_LAT,
      radiusMeters: 450,
      trigger: 'entry',
    }
  );
  const [selectedVertex, setSelectedVertex] = useState<number | null>(null);
  const [movingVertexMode, setMovingVertexMode] = useState(false);
  const [alertMode, setAlertMode] = useState<AlertMode>(
    initialStop?.alertMode ?? 'alarm'
  );
  const [playOn, setPlayOn] = useState<PlayOnTarget>(
    initialStop?.playOn ?? 'earphones'
  );
  const [nudges, setNudges] = useState<NudgeMinute[]>(
    initialStop?.nudges ?? [2, 5]
  );

  const [searchQuery, setSearchQuery] = useState('');
  const [searchOpen, setSearchOpen] = useState(false);
  const [searching, setSearching] = useState(false);
  const [searchResults, setSearchResults] = useState<GeocodeResult[]>([]);
  const [nudgeModalOpen, setNudgeModalOpen] = useState(false);
  const [speakerModalOpen, setSpeakerModalOpen] = useState(false);
  const [sheetCollapsed, setSheetCollapsed] = useState(false);

  const sheetTranslateY = useSharedValue(0);
  const COLLAPSED_OFFSET = 270;

  useEffect(() => {
    sheetTranslateY.value = withSpring(sheetCollapsed ? COLLAPSED_OFFSET : 0, {
      damping: 22,
      stiffness: 220,
    });
  }, [sheetCollapsed, sheetTranslateY]);

  const sheetAnimStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: sheetTranslateY.value }],
  }));

  const handlePanResponder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: (_, g) => Math.abs(g.dy) > 6,
      onPanResponderRelease: (_, g) => {
        if (g.dy > 28) setSheetCollapsed(true);
        else if (g.dy < -28) setSheetCollapsed(false);
        else setSheetCollapsed((prev) => !prev);
      },
    })
  ).current;

  // Live debounced geocoding search (ArcGIS World Geocoder + Nominatim fallback)
  useEffect(() => {
    const q = searchQuery.trim();
    if (!searchOpen || q.length < 2) {
      setSearchResults([]);
      setSearching(false);
      return;
    }

    const ctrl = new AbortController();
    setSearching(true);
    const timer = setTimeout(async () => {
      try {
        const results = await searchPlaces(q, ctrl.signal, currentLocation);
        if (!ctrl.signal.aborted) {
          setSearchResults(results);
        }
      } finally {
        if (!ctrl.signal.aborted) {
          setSearching(false);
        }
      }
    }, 320);

    return () => {
      clearTimeout(timer);
      ctrl.abort();
    };
  }, [searchQuery, searchOpen, currentLocation]);

  const triggerImmediateSearch = async () => {
    const q = searchQuery.trim();
    if (q.length < 2) return;
    setSearchOpen(true);
    setSearching(true);
    const results = await searchPlaces(q, undefined, currentLocation);
    setSearchResults(results);
    setSearching(false);
  };

  const mapCenter = useMemo(() => getZoneCenter(zone), [zone]);

  // Exact matching saved stop so Heart cleanly toggles Save <-> Unsave
  const matchedSavedStop = useMemo(
    () =>
      savedStops.find(
        (s) =>
          (stopId !== null && s.id === stopId) ||
          s.name.trim().toLowerCase() === name.trim().toLowerCase()
      ) ?? null,
    [savedStops, stopId, name]
  );
  const isSaved = matchedSavedStop !== null;

  const filteredSaved = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return savedStops;
    return savedStops.filter((s) => s.name.toLowerCase().includes(q));
  }, [savedStops, searchQuery]);

  const filteredRecents = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const savedNames = new Set(
      savedStops.map((s) => s.name.trim().toLowerCase())
    );
    return recentPlaces.filter((r) => {
      const lower = r.name.trim().toLowerCase();
      if (savedNames.has(lower)) return false;
      return !q || lower.includes(q);
    });
  }, [recentPlaces, savedStops, searchQuery]);

  const applySavedStop = (stop: SavedStop) => {
    playTapFeedback();
    Keyboard.dismiss();
    setStopId(stop.id);
    setName(stop.name);
    setSearchQuery('');
    setAccentColor(stop.accentColor);
    setZone(stop.zone);
    setSelectedVertex(null);
    setMovingVertexMode(false);
    setAlertMode(stop.alertMode);
    setPlayOn(stop.playOn);
    setNudges(stop.nudges);
    setSearchOpen(false);
  };

  const applyCoordinateChoice = (placeName: string, coord: LngLat) => {
    playTapFeedback();
    Keyboard.dismiss();
    setStopId(null);
    setName(placeName);
    setSearchQuery('');
    setSelectedVertex(null);
    setMovingVertexMode(false);
    addRecentPlace(placeName, coord);
    if (zone.type === 'circle') {
      setZone({ ...zone, center: coord });
    } else {
      setZone(createDefaultPolygonAround(coord));
    }
    setSearchOpen(false);
  };

  const applyRecentPlace = (recent: RecentPlace) => {
    applyCoordinateChoice(recent.name, recent.coordinate);
  };

  const applyGeocodeResult = (res: GeocodeResult) => {
    applyCoordinateChoice(res.name, res.coordinate);
  };

  const handleZoneTypeChange = (nextType: 'circle' | 'polygon') => {
    setSelectedVertex(null);
    setMovingVertexMode(false);
    if (nextType === 'circle') {
      const center = getZoneCenter(zone);
      setZone({
        type: 'circle',
        center,
        radiusMeters: zone.type === 'circle' ? zone.radiusMeters : 450,
        trigger: zone.type === 'circle' ? zone.trigger : 'entry',
      });
    } else {
      setZone(createDefaultPolygonAround(getZoneCenter(zone)));
    }
  };

  const handleMapTap = async (coord: LngLat) => {
    if (searchOpen) {
      setSearchOpen(false);
      Keyboard.dismiss();
    }
    if (zone.type === 'circle') {
      playTapFeedback();
      setZone({ ...zone, center: coord });
      const label = await reverseGeocode(coord);
      if (label) {
        setStopId(null);
        setName(label);
      }
    }
  };

  const handleAddPolygonVertex = (coord: LngLat) => {
    if (zone.type !== 'polygon' || zone.vertices.length >= 10) return;
    playTapFeedback();
    const nextVerts = [...zone.vertices, coord];
    setZone({ type: 'polygon', vertices: nextVerts });
    setSelectedVertex(nextVerts.length - 1);
    setMovingVertexMode(false);
  };

  const handleMovePolygonVertex = (index: number, coord: LngLat) => {
    if (zone.type !== 'polygon' || index < 0 || index >= zone.vertices.length) {
      return;
    }
    playTapFeedback();
    const nextVerts = zone.vertices.map((v, i) => (i === index ? coord : v));
    setZone({ type: 'polygon', vertices: nextVerts });
  };

  const handleAddAfterSelected = () => {
    if (zone.type !== 'polygon' || zone.vertices.length >= 10) return;
    playTapFeedback();
    const idx = selectedVertex ?? zone.vertices.length - 1;
    const res = insertVertexAfter(zone.vertices, idx);
    setZone({ type: 'polygon', vertices: res.vertices });
    setSelectedVertex(res.newIndex);
    setMovingVertexMode(false);
  };

  const handleDeleteSelectedVertex = () => {
    if (
      zone.type !== 'polygon' ||
      selectedVertex === null ||
      zone.vertices.length <= 3
    ) {
      return;
    }
    playTapFeedback();
    const nextVerts = zone.vertices.filter((_, i) => i !== selectedVertex);
    setZone({ type: 'polygon', vertices: nextVerts });
    setSelectedVertex(null);
    setMovingVertexMode(false);
  };

  const handleUndoPolygon = () => {
    if (zone.type !== 'polygon' || zone.vertices.length <= 3) return;
    playTapFeedback();
    setZone({ type: 'polygon', vertices: zone.vertices.slice(0, -1) });
    setSelectedVertex(null);
    setMovingVertexMode(false);
  };

  const handleResetPolygon = () => {
    playTapFeedback();
    setZone(createDefaultPolygonAround(getZoneCenter(zone)));
    setSelectedVertex(null);
    setMovingVertexMode(false);
  };

  const handleToggleNudge = (m: 0 | NudgeMinute) => {
    playTapFeedback();
    if (m === 0) {
      setNudges([]);
      return;
    }
    setNudges((prev) =>
      prev.includes(m)
        ? prev.filter((item) => item !== m)
        : [...prev, m].sort((a, b) => a - b)
    );
  };

  /**
   * Heart toggles BOTH Save AND Unsave cleanly!
   */
  const handleToggleFavorite = () => {
    playTapFeedback();
    if (matchedSavedStop) {
      deleteStop(matchedSavedStop.id);
      setStopId(null);
      return;
    }

    const id = stopId ?? `stop-${Date.now()}`;
    const payload: SavedStop = {
      id,
      name: name.trim() || 'Saved Stop',
      accentColor:
        accentColor || STOP_COLORS[savedStops.length % STOP_COLORS.length],
      icon: 'transit',
      zone,
      alertMode,
      playOn,
      nudges,
      createdAt: Date.now(),
    };
    saveStop(payload);
    setStopId(id);
  };

  const handlePlayOnChange = (target: PlayOnTarget) => {
    if (target === 'speaker' && playOn !== 'speaker') {
      setSpeakerModalOpen(true);
      return;
    }
    setPlayOn(target);
  };

  const handleStart = () => {
    playTapFeedback();
    const cleanName = name.trim() || 'Pinned Stop';
    addRecentPlace(cleanName, getZoneCenter(zone));
    startTrip({
      stopId: stopId ?? undefined,
      destinationName: cleanName,
      zone,
      alertMode,
      playOn,
      nudges,
      isDemoMode: settings.demoMode,
    });
  };

  const unpluggedWarning = !audioRoute.connected;

  const alertModePalette: Record<
    AlertMode,
    { bg: string; border: string; text: string }
  > = {
    notify: { bg: palette.blueSoft, border: palette.blue, text: palette.blue },
    vibrate: {
      bg: palette.amberSoft,
      border: palette.amber,
      text: palette.amber,
    },
    alarm: {
      bg: palette.violetSoft,
      border: palette.violet,
      text: palette.violet,
    },
  };

  const hasDropdownContent =
    filteredSaved.length > 0 ||
    filteredRecents.length > 0 ||
    searchResults.length > 0 ||
    searching;

  return (
    <View style={[styles.root, { backgroundColor: palette.canvas }]}>
      {/* Full-Bleed Map */}
      <HimpilMap
        center={mapCenter}
        zoom={14.2}
        zone={zone}
        selectedVertexIndex={selectedVertex}
        movingVertexMode={movingVertexMode}
        onMapPress={handleMapTap}
        onSelectVertex={(idx) => {
          playTapFeedback();
          setSelectedVertex(idx);
          if (idx === null) setMovingVertexMode(false);
        }}
        onAddVertex={handleAddPolygonVertex}
        onMoveVertex={handleMovePolygonVertex}
      />

      {/* Top Search Bar + Saved / Recents / Live Results Dropdown */}
      <View
        style={[
          styles.topOverlay,
          { top: Math.max(14, insets.top + 8) },
        ]}
      >
        <View style={styles.searchRow}>
          <Pressable
            onPress={() => {
              playTapFeedback();
              Keyboard.dismiss();
              navigateTab('home');
            }}
            style={[
              styles.circleBtn,
              shadows.card,
              { backgroundColor: palette.surfaceElevated },
            ]}
          >
            <ChevronLeft
              size={20}
              color={palette.inkPrimary}
              strokeWidth={2.3}
            />
          </Pressable>

          <View
            style={[
              styles.searchPill,
              shadows.card,
              { backgroundColor: palette.surfaceElevated },
            ]}
          >
            <Search size={16} color={palette.inkMuted} strokeWidth={2.2} />
            <TextInput
              value={searchQuery}
              onFocus={() => setSearchOpen(true)}
              onChangeText={(txt) => {
                setSearchQuery(txt);
                setSearchOpen(true);
              }}
              onSubmitEditing={triggerImmediateSearch}
              returnKeyType="search"
              placeholder={t('searchPlaceholder')}
              placeholderTextColor={palette.inkMuted}
              style={[styles.searchInput, { color: palette.inkPrimary }]}
            />
            {searching ? (
              <ActivityIndicator size="small" color={palette.green} />
            ) : searchQuery.length > 0 || searchOpen ? (
              <Pressable
                onPress={() => {
                  if (searchQuery.length > 0) {
                    setSearchQuery('');
                    setSearchResults([]);
                  } else {
                    setSearchOpen(false);
                    Keyboard.dismiss();
                  }
                }}
                hitSlop={10}
              >
                <X size={16} color={palette.inkMuted} strokeWidth={2.3} />
              </Pressable>
            ) : null}
          </View>
        </View>

        {/* Search Dropdown: Saved (name only) + Recents (name only) + Live PH Search Results */}
        {searchOpen && hasDropdownContent ? (
          <View
            style={[
              styles.dropdown,
              shadows.card,
              { backgroundColor: palette.surfaceElevated },
            ]}
          >
            <ScrollView
              style={styles.dropdownScroll}
              keyboardShouldPersistTaps="handled"
            >
              {/* Live Search Results */}
              {searchResults.length > 0 ? (
                <View style={styles.dropdownGroup}>
                  {searchResults.map((res) => (
                    <Pressable
                      key={res.id}
                      onPress={() => applyGeocodeResult(res)}
                      style={styles.dropdownRow}
                    >
                      <Search
                        size={14}
                        color={palette.green}
                        strokeWidth={2.3}
                      />
                      <View style={styles.dropdownTextWrap}>
                        <Text
                          style={[
                            styles.dropdownName,
                            { color: palette.inkPrimary },
                          ]}
                          numberOfLines={1}
                        >
                          {res.name}
                        </Text>
                        {res.subtitle ? (
                          <Text
                            style={[
                              styles.dropdownSub,
                              { color: palette.inkMuted },
                            ]}
                            numberOfLines={1}
                          >
                            {res.subtitle}
                          </Text>
                        ) : null}
                      </View>
                    </Pressable>
                  ))}
                </View>
              ) : null}

              {/* Saved Locations (Place Name Only) */}
              {filteredSaved.length > 0 ? (
                <View style={styles.dropdownGroup}>
                  <Text
                    style={[styles.sectionTag, { color: palette.inkMuted }]}
                  >
                    Saved
                  </Text>
                  {filteredSaved.map((s) => (
                    <Pressable
                      key={s.id}
                      onPress={() => applySavedStop(s)}
                      style={[
                        styles.dropdownRow,
                        { backgroundColor: palette.surfaceSubtle },
                      ]}
                    >
                      <View
                        style={[
                          styles.savedMiniDot,
                          { backgroundColor: s.accentColor },
                        ]}
                      >
                        <MapPin size={12} color="#FFFFFF" strokeWidth={2.5} />
                      </View>
                      <Text
                        style={[
                          styles.dropdownName,
                          { color: palette.inkPrimary, flex: 1 },
                        ]}
                        numberOfLines={1}
                      >
                        {s.name}
                      </Text>
                    </Pressable>
                  ))}
                </View>
              ) : null}

              {/* Recents (Place Name Only) */}
              {filteredRecents.length > 0 ? (
                <View style={styles.dropdownGroup}>
                  <Text
                    style={[styles.sectionTag, { color: palette.inkMuted }]}
                  >
                    Recents
                  </Text>
                  {filteredRecents.map((r) => (
                    <Pressable
                      key={r.id}
                      onPress={() => applyRecentPlace(r)}
                      style={styles.dropdownRow}
                    >
                      <Clock
                        size={14}
                        color={palette.inkMuted}
                        strokeWidth={2.2}
                      />
                      <Text
                        style={[
                          styles.dropdownName,
                          { color: palette.inkPrimary, flex: 1 },
                        ]}
                        numberOfLines={1}
                      >
                        {r.name}
                      </Text>
                    </Pressable>
                  ))}
                </View>
              ) : null}
            </ScrollView>
          </View>
        ) : null}
      </View>

      {/* Selected Polygon Vertex Floating Chip (Move + Add + Delete; drag amber handle directly OR tap Move then tap map) */}
      {zone.type === 'polygon' && selectedVertex !== null && !searchOpen ? (
        <View
          style={[
            styles.vertexChip,
            shadows.card,
            {
              top: Math.max(70, insets.top + 64),
              backgroundColor: palette.surfaceElevated,
            },
          ]}
        >
          <View
            style={[styles.vertexColorDot, { backgroundColor: palette.amber }]}
          />
          <Text style={[styles.vertexLabel, { color: palette.inkPrimary }]}>
            {t('point')} {selectedVertex + 1}
          </Text>
          <Pressable
            onPress={() => {
              playTapFeedback();
              setMovingVertexMode((prev) => !prev);
            }}
            style={[
              styles.vertexActionBtn,
              styles.moveBtn,
              {
                backgroundColor: movingVertexMode
                  ? palette.amber
                  : palette.amberSoft,
              },
            ]}
          >
            <Move
              size={11}
              color={movingVertexMode ? '#FFFFFF' : palette.amber}
              strokeWidth={2.5}
            />
            <Text
              style={[
                styles.vertexDelText,
                { color: movingVertexMode ? '#FFFFFF' : palette.amber },
              ]}
            >
              {movingVertexMode ? 'Tap map' : 'Move'}
            </Text>
          </Pressable>
          <Pressable
            onPress={handleAddAfterSelected}
            style={[
              styles.vertexActionBtn,
              { backgroundColor: palette.green },
            ]}
          >
            <Text style={styles.vertexAddText}>{t('add')}</Text>
          </Pressable>
          <Pressable
            onPress={handleDeleteSelectedVertex}
            style={[
              styles.vertexActionBtn,
              { backgroundColor: palette.roseSoft },
            ]}
          >
            <Text style={[styles.vertexDelText, { color: palette.rose }]}>
              {t('delete')}
            </Text>
          </Pressable>
        </View>
      ) : null}

      {/* Draggable Bottom Configuration Sheet */}
      <Animated.View
        style={[
          styles.sheet,
          shadows.sheet,
          {
            backgroundColor: palette.surfaceElevated,
            paddingBottom: Math.max(20, insets.bottom + 12),
          },
          sheetAnimStyle,
        ]}
      >
        <View style={styles.handleHit} {...handlePanResponder.panHandlers}>
          <View
            style={[styles.handleBar, { backgroundColor: palette.dragHandle }]}
          />
        </View>

        <View style={styles.sheetContent}>
          {/* Location Name + Sleek Pink-Red Save/Unsave Heart */}
          <View style={styles.titleRow}>
            <Text
              style={[styles.stopTitle, { color: palette.inkPrimary }]}
              numberOfLines={1}
            >
              {name}
            </Text>
            <Pressable
              onPress={handleToggleFavorite}
              style={[
                styles.favBtn,
                {
                  backgroundColor: isSaved ? palette.rose : palette.roseSoft,
                },
              ]}
              accessibilityLabel={isSaved ? 'Unsave stop' : 'Save stop'}
            >
              <Heart
                size={15}
                color={isSaved ? '#FFFFFF' : palette.rose}
                fill={isSaved ? '#FFFFFF' : 'none'}
                strokeWidth={2.3}
              />
            </Pressable>
          </View>

          {/* Zone Type Row + Circle Entry/Exit OR Polygon Undo/Reset */}
          <View style={styles.zoneRow}>
            <SlidingSegmentedControl
              style={styles.zoneSeg}
              value={zone.type}
              onChange={handleZoneTypeChange}
              activeColor={
                zone.type === 'polygon' ? palette.amber : palette.green
              }
              options={[
                { value: 'circle', label: t('circle') },
                { value: 'polygon', label: t('polygon') },
              ]}
            />

            {zone.type === 'circle' ? (
              <SlidingSegmentedControl<CircleTrigger>
                style={styles.triggerSeg}
                value={zone.trigger}
                onChange={(trigger) => setZone({ ...zone, trigger })}
                activeColor={palette.blue}
                options={[
                  { value: 'entry', label: t('entry') },
                  { value: 'exit', label: t('exit') },
                ]}
              />
            ) : (
              <View style={styles.polyBtnGroup}>
                <Pressable
                  onPress={handleUndoPolygon}
                  style={[
                    styles.polyPillBtn,
                    { backgroundColor: palette.surfaceSubtle },
                  ]}
                >
                  <Text
                    style={[
                      styles.polyPillText,
                      { color: palette.inkPrimary },
                    ]}
                  >
                    {t('undo')}
                  </Text>
                </Pressable>
                <Pressable
                  onPress={handleResetPolygon}
                  style={[
                    styles.polyPillBtn,
                    { backgroundColor: palette.roseSoft },
                  ]}
                >
                  <Text
                    style={[styles.polyPillText, { color: palette.rose }]}
                  >
                    {t('reset')}
                  </Text>
                </Pressable>
              </View>
            )}
          </View>

          {/* Circle Radius Slider */}
          {zone.type === 'circle' ? (
            <View style={styles.sliderBlock}>
              <View style={styles.sliderHeader}>
                <Text style={[styles.metaLabel, { color: palette.inkMuted }]}>
                  {t('radius')}
                </Text>
                <Text
                  style={[styles.metaValue, { color: palette.inkPrimary }]}
                >
                  {formatDist(zone.radiusMeters)}
                </Text>
              </View>
              <HimpilSlider
                value={zone.radiusMeters}
                min={150}
                max={1500}
                step={50}
                accentColor={palette.green}
                onChange={(radiusMeters) =>
                  setZone({ ...zone, radiusMeters })
                }
              />
            </View>
          ) : null}

          {/* Clean Dashed-Border Multi-Color Alarm Type Pills */}
          <View style={styles.alertModeRow}>
            {(['notify', 'vibrate', 'alarm'] as AlertMode[]).map((mode) => {
              const active = alertMode === mode;
              const styleDef = alertModePalette[mode];
              return (
                <Pressable
                  key={mode}
                  onPress={() => {
                    playTapFeedback();
                    setAlertMode(mode);
                  }}
                  style={[
                    styles.alertModePill,
                    {
                      backgroundColor: active ? styleDef.bg : palette.canvas,
                      borderColor: active
                        ? styleDef.border
                        : palette.borderHairline,
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.alertModeText,
                      {
                        color: active ? styleDef.text : palette.inkSecondary,
                      },
                    ]}
                  >
                    {t(mode)}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          {/* Subtle Nudge Popup Trigger Row */}
          <View style={styles.nudgeRow}>
            <Text style={[styles.rowLabel, { color: palette.inkSecondary }]}>
              {t('subtleNudge')}
            </Text>
            <Pressable
              onPress={() => {
                playTapFeedback();
                setNudgeModalOpen(true);
              }}
              style={[
                styles.nudgeTrigger,
                { backgroundColor: palette.surfaceSubtle },
              ]}
            >
              <View
                style={[styles.nudgeDot, { backgroundColor: palette.amber }]}
              />
              <Text
                style={[styles.nudgeTriggerText, { color: palette.inkPrimary }]}
              >
                {formatNudgesLabel(nudges, t('off'))}
              </Text>
              <ChevronDown
                size={14}
                color={palette.inkMuted}
                strokeWidth={2.4}
              />
            </Pressable>
          </View>

          {/* Bottom Action Row: Play On Toggle BESIDE Start -> */}
          <View style={styles.bottomActionRow}>
            <View style={styles.playOnCol}>
              <Text style={[styles.playOnLabel, { color: palette.inkMuted }]}>
                {t('playOn')}
              </Text>
              <SlidingSegmentedControl<PlayOnTarget>
                value={playOn}
                onChange={handlePlayOnChange}
                activeColor={
                  playOn === 'earphones'
                    ? unpluggedWarning
                      ? palette.rose
                      : palette.green
                    : palette.amber
                }
                options={[
                  {
                    value: 'earphones',
                    label: t('earphones'),
                    inactiveTextColor: unpluggedWarning
                      ? palette.rose
                      : undefined,
                    icon: unpluggedWarning ? (
                      <Unplug
                        size={13}
                        color={
                          playOn === 'earphones' ? '#FFFFFF' : palette.rose
                        }
                        strokeWidth={2.4}
                      />
                    ) : undefined,
                  },
                  { value: 'speaker', label: t('speaker') },
                ]}
              />
            </View>

            <Pressable
              onPress={handleStart}
              style={[
                styles.startBtn,
                shadows.greenGlow,
                { backgroundColor: palette.green },
              ]}
            >
              <Text style={styles.startBtnText}>{t('start')}</Text>
              <ArrowRight size={17} color="#FFFFFF" strokeWidth={2.4} />
            </Pressable>
          </View>
        </View>
      </Animated.View>

      {/* Centered Vertical Multi-Select Subtle Nudge Modal */}
      <Modal
        visible={nudgeModalOpen}
        transparent
        animationType="fade"
        onRequestClose={() => setNudgeModalOpen(false)}
      >
        <Pressable
          style={styles.modalBackdrop}
          onPress={() => setNudgeModalOpen(false)}
        >
          <Pressable
            onPress={() => {}}
            style={[
              styles.modalCard,
              shadows.card,
              { backgroundColor: palette.surfaceElevated },
            ]}
          >
            <View style={styles.modalHeader}>
              <Text style={[styles.modalTitle, { color: palette.inkPrimary }]}>
                {t('subtleNudge')}
              </Text>
              <Pressable
                onPress={() => {
                  playTapFeedback();
                  setNudgeModalOpen(false);
                }}
                style={[
                  styles.modalDonePill,
                  { backgroundColor: palette.greenSoft },
                ]}
              >
                <Text style={[styles.modalDoneText, { color: palette.green }]}>
                  {t('done')}
                </Text>
              </Pressable>
            </View>

            <View style={styles.modalList}>
              {NUDGE_OPTIONS.map((opt) => {
                const isOff = opt === 0;
                const selected = isOff
                  ? nudges.length === 0
                  : nudges.includes(opt);
                return (
                  <Pressable
                    key={opt}
                    onPress={() => handleToggleNudge(opt)}
                    style={[
                      styles.modalRowBtn,
                      {
                        backgroundColor: selected
                          ? palette.green
                          : palette.surfaceSubtle,
                      },
                    ]}
                  >
                    <Text
                      style={[
                        styles.modalRowText,
                        { color: selected ? '#FFFFFF' : palette.inkPrimary },
                      ]}
                    >
                      {isOff ? t('off') : `${opt} ${t('minBefore')}`}
                    </Text>
                    {selected ? (
                      <Check size={16} color="#FFFFFF" strokeWidth={2.8} />
                    ) : null}
                  </Pressable>
                );
              })}
            </View>
          </Pressable>
        </Pressable>
      </Modal>

      {/* Centered Speaker Confirmation Modal */}
      <Modal
        visible={speakerModalOpen}
        transparent
        animationType="fade"
        onRequestClose={() => setSpeakerModalOpen(false)}
      >
        <Pressable
          style={styles.modalBackdrop}
          onPress={() => setSpeakerModalOpen(false)}
        >
          <Pressable
            onPress={() => {}}
            style={[
              styles.modalCard,
              shadows.card,
              { backgroundColor: palette.surfaceElevated },
            ]}
          >
            <View
              style={[
                styles.speakerIconBadge,
                { backgroundColor: palette.amberSoft },
              ]}
            >
              <Volume2 size={20} color={palette.amber} strokeWidth={2.3} />
            </View>
            <Text style={[styles.modalTitle, { color: palette.inkPrimary }]}>
              {t('allowSpeakerTitle')}
            </Text>
            <Text style={[styles.modalBody, { color: palette.inkSecondary }]}>
              {t('allowSpeakerBody')}
            </Text>
            <View style={styles.modalBtnRow}>
              <Pressable
                onPress={() => {
                  playTapFeedback();
                  setSpeakerModalOpen(false);
                }}
                style={[
                  styles.modalActionBtn,
                  { backgroundColor: palette.surfaceSubtle },
                ]}
              >
                <Text
                  style={[
                    styles.modalActionText,
                    { color: palette.inkPrimary },
                  ]}
                >
                  {t('cancel')}
                </Text>
              </Pressable>
              <Pressable
                onPress={() => {
                  playTapFeedback();
                  setPlayOn('speaker');
                  setSpeakerModalOpen(false);
                }}
                style={[
                  styles.modalActionBtn,
                  shadows.greenGlow,
                  { backgroundColor: palette.green },
                ]}
              >
                <Text style={[styles.modalActionText, { color: '#FFFFFF' }]}>
                  {t('allow')}
                </Text>
              </Pressable>
            </View>
          </Pressable>
        </Pressable>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  topOverlay: {
    position: 'absolute',
    left: spacing.md,
    right: spacing.md,
    zIndex: 40,
    elevation: 28,
    gap: 8,
  },
  searchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  circleBtn: {
    width: 42,
    height: 42,
    borderRadius: 21,
    alignItems: 'center',
    justifyContent: 'center',
  },
  searchPill: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 14,
    height: 42,
    borderRadius: radii.pill,
  },
  searchInput: {
    flex: 1,
    fontFamily: fonts.semiBold,
    fontSize: 13,
    paddingVertical: 0,
  },
  dropdown: {
    borderRadius: radii.md,
    padding: 10,
    maxHeight: 270,
    elevation: 24,
  },
  dropdownScroll: {
    flexGrow: 0,
  },
  dropdownGroup: {
    gap: 4,
    marginBottom: 8,
  },
  sectionTag: {
    fontFamily: fonts.semiBold,
    fontSize: 11,
    paddingHorizontal: 6,
    paddingBottom: 2,
  },
  dropdownRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 10,
    paddingVertical: 9,
    borderRadius: 12,
  },
  savedMiniDot: {
    width: 24,
    height: 24,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dropdownTextWrap: {
    flex: 1,
  },
  dropdownName: {
    fontFamily: fonts.bold,
    fontSize: 13,
  },
  dropdownSub: {
    fontFamily: fonts.medium,
    fontSize: 11,
  },
  vertexChip: {
    position: 'absolute',
    alignSelf: 'center',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    paddingVertical: 7,
    paddingHorizontal: 12,
    borderRadius: radii.pill,
    zIndex: 25,
    elevation: 18,
  },
  vertexColorDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  vertexLabel: {
    fontFamily: fonts.bold,
    fontSize: 12,
  },
  vertexActionBtn: {
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: radii.pill,
  },
  moveBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  vertexAddText: {
    fontFamily: fonts.bold,
    fontSize: 11,
    color: '#FFFFFF',
  },
  vertexDelText: {
    fontFamily: fonts.bold,
    fontSize: 11,
  },
  sheet: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    borderTopLeftRadius: 30,
    borderTopRightRadius: 30,
    zIndex: 15,
  },
  handleHit: {
    alignItems: 'center',
    paddingTop: 12,
    paddingBottom: 8,
  },
  handleBar: {
    width: 40,
    height: 4,
    borderRadius: 2,
  },
  sheetContent: {
    paddingHorizontal: spacing.xl,
    gap: 14,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  stopTitle: {
    flex: 1,
    fontFamily: fonts.bold,
    fontSize: 18,
    letterSpacing: -0.3,
  },
  favBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
  },
  zoneRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  zoneSeg: {
    width: 154,
  },
  triggerSeg: {
    width: 126,
  },
  polyBtnGroup: {
    flexDirection: 'row',
    gap: 6,
  },
  polyPillBtn: {
    paddingHorizontal: 13,
    paddingVertical: 7,
    borderRadius: radii.pill,
  },
  polyPillText: {
    fontFamily: fonts.semiBold,
    fontSize: 12,
  },
  sliderBlock: {
    gap: 2,
  },
  sliderHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  metaLabel: {
    fontFamily: fonts.semiBold,
    fontSize: 12,
  },
  metaValue: {
    fontFamily: fonts.bold,
    fontSize: 12,
  },
  alertModeRow: {
    flexDirection: 'row',
    gap: 8,
  },
  alertModePill: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 16,
    borderWidth: 1.5,
    borderStyle: 'dashed',
    alignItems: 'center',
  },
  alertModeText: {
    fontFamily: fonts.bold,
    fontSize: 12,
  },
  nudgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  rowLabel: {
    fontFamily: fonts.semiBold,
    fontSize: 13,
  },
  nudgeTrigger: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: radii.pill,
  },
  nudgeDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  nudgeTriggerText: {
    fontFamily: fonts.bold,
    fontSize: 12,
  },
  bottomActionRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    gap: 10,
    paddingTop: 2,
  },
  playOnCol: {
    flex: 1,
    gap: 4,
  },
  playOnLabel: {
    fontFamily: fonts.semiBold,
    fontSize: 11,
    paddingLeft: 4,
  },
  startBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 22,
    height: 46,
    borderRadius: radii.pill,
  },
  startBtnText: {
    fontFamily: fonts.bold,
    fontSize: 14,
    color: '#FFFFFF',
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(11, 11, 14, 0.34)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },
  modalCard: {
    width: '100%',
    maxWidth: 310,
    borderRadius: 24,
    padding: 20,
    gap: 12,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  modalTitle: {
    fontFamily: fonts.bold,
    fontSize: 16,
  },
  modalDonePill: {
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: radii.pill,
  },
  modalDoneText: {
    fontFamily: fonts.bold,
    fontSize: 12,
  },
  modalList: {
    gap: 8,
  },
  modalRowBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 16,
  },
  modalRowText: {
    fontFamily: fonts.bold,
    fontSize: 13,
  },
  speakerIconBadge: {
    width: 42,
    height: 42,
    borderRadius: 21,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalBody: {
    fontFamily: fonts.regular,
    fontSize: 13,
    lineHeight: 19,
  },
  modalBtnRow: {
    flexDirection: 'row',
    gap: 8,
    paddingTop: 4,
  },
  modalActionBtn: {
    flex: 1,
    paddingVertical: 11,
    borderRadius: radii.pill,
    alignItems: 'center',
  },
  modalActionText: {
    fontFamily: fonts.bold,
    fontSize: 13,
  },
});
