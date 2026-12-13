import {
  activateKeepAwakeAsync,
  deactivateKeepAwake,
} from 'expo-keep-awake';
import { ArrowRight, Bell, ChevronLeft } from 'lucide-react-native';
import React, { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, {
  runOnJS,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { HimpilMap } from '../components/map/HimpilMap';
import { CircularProgressRing } from '../components/ui/CircularProgressRing';
import { formatNudgesLabel } from '../i18n/translations';
import { useHimpilStore } from '../state/HimpilStore';
import { DEFAULT_CENTER_LNG_LAT } from '../theme/mapStyle';
import { useHimpilTheme } from '../theme/ThemeContext';
import { fonts, radii, shadows, spacing } from '../theme/tokens';

/**
 * Screen 3: On the Trip + Clean Minimal Wake Overlay
 * - Full-bleed live map with drawn zone, route, and moving commuter puck
 * - Compact bottom trip sheet with ETA, distance, circular ring, and larger bold red Stop button
 * - Zero debug buttons, zero fluff copy, zero uppercase tracked labels
 * - Clean Wake Overlay with Reanimated Slide-to-Stop gesture
 */
export function OnTripScreen() {
  const { palette, t, formatDist, playTapFeedback } = useHimpilTheme();
  const insets = useSafeAreaInsets();
  const {
    activeTripConfig,
    tripSnapshot,
    showWakeOverlay,
    settings,
    navigateTab,
    stopTrip,
    dismissWakeOverlay,
  } = useHimpilStore();

  useEffect(() => {
    if (settings.keepAwake && activeTripConfig) {
      activateKeepAwakeAsync('himpil-trip').catch(() => {});
      return () => {
        deactivateKeepAwake('himpil-trip').catch(() => {});
      };
    }
  }, [settings.keepAwake, activeTripConfig]);

  const [trackWidth, setTrackWidth] = useState(0);
  const knobX = useSharedValue(0);
  const pulseScale = useSharedValue(1);
  const pulseOpacity = useSharedValue(0.65);

  useEffect(() => {
    if (showWakeOverlay) {
      knobX.value = 0;
      pulseScale.value = withRepeat(withTiming(1.65, { duration: 1500 }), -1, false);
      pulseOpacity.value = withRepeat(withTiming(0, { duration: 1500 }), -1, false);
    }
  }, [showWakeOverlay, knobX, pulseScale, pulseOpacity]);

  const maxSlide = Math.max(0, trackWidth - 64);

  const slideGesture = Gesture.Pan()
    .onUpdate((e) => {
      knobX.value = Math.max(0, Math.min(maxSlide, e.translationX));
    })
    .onEnd(() => {
      if (maxSlide > 20 && knobX.value >= maxSlide * 0.78) {
        knobX.value = withSpring(maxSlide);
        runOnJS(playTapFeedback)();
        runOnJS(dismissWakeOverlay)();
      } else {
        knobX.value = withSpring(0, { damping: 18, stiffness: 240 });
      }
    });

  const knobStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: knobX.value }],
  }));

  const pulseStyle = useAnimatedStyle(() => ({
    opacity: pulseOpacity.value,
    transform: [{ scale: pulseScale.value }],
  }));

  if (!activeTripConfig) return null;

  const etaDisplay =
    tripSnapshot.phase === 'arrived'
      ? t('arrived')
      : `${Math.max(1, Math.ceil(tripSnapshot.etaMinutes ?? 1))} min`;

  const statusText =
    tripSnapshot.phase === 'arrived'
      ? t('arrived')
      : tripSnapshot.firedNudges.length > 0
        ? `${tripSnapshot.firedNudges[tripSnapshot.firedNudges.length - 1]}m`
        : t('enRoute');

  return (
    <View style={[styles.root, { backgroundColor: palette.canvas }]}>
      <HimpilMap
        center={tripSnapshot.currentPosition ?? DEFAULT_CENTER_LNG_LAT}
        zoom={14}
        zone={activeTripConfig.zone}
        routeCoords={tripSnapshot.routeCoords}
        userPosition={tripSnapshot.currentPosition}
        interactive={false}
      />

      {/* Top Back + Status Pill */}
      <View
        style={[
          styles.topBar,
          { top: Math.max(14, insets.top + 8) },
        ]}
      >
        <Pressable
          onPress={() => {
            playTapFeedback();
            navigateTab('home');
          }}
          style={[
            styles.backBtn,
            shadows.card,
            { backgroundColor: palette.surfaceElevated },
          ]}
        >
          <ChevronLeft size={20} color={palette.inkPrimary} strokeWidth={2.3} />
        </Pressable>

        <View
          style={[
            styles.statusPill,
            shadows.card,
            { backgroundColor: palette.surfaceElevated },
          ]}
        >
          <View
            style={[styles.statusDot, { backgroundColor: palette.green }]}
          />
          <Text style={[styles.statusText, { color: palette.inkPrimary }]}>
            {statusText}
          </Text>
        </View>
      </View>

      {/* Compact Clean Bottom Sheet with Larger Bold Red Stop Button */}
      <View
        style={[
          styles.sheet,
          shadows.sheet,
          {
            backgroundColor: palette.surfaceElevated,
            paddingBottom: Math.max(22, insets.bottom + 14),
          },
        ]}
      >
        <View
          style={[styles.handleBar, { backgroundColor: palette.dragHandle }]}
        />

        <View style={styles.headerRow}>
          <View style={styles.headerText}>
            <Text
              style={[styles.destTitle, { color: palette.inkPrimary }]}
              numberOfLines={1}
            >
              {activeTripConfig.destinationName}
            </Text>
            <View style={styles.etaRow}>
              <Text style={[styles.etaText, { color: palette.green }]}>
                {etaDisplay}
              </Text>
              <Text style={[styles.distText, { color: palette.inkMuted }]}>
                {formatDist(tripSnapshot.distanceMeters ?? 0)}
              </Text>
            </View>
          </View>

          <CircularProgressRing
            percent={tripSnapshot.progressPercent}
            size={52}
            strokeWidth={3.5}
            color={palette.green}
          />
        </View>

        <View style={styles.footerRow}>
          <View style={styles.chipsWrap}>
            <View
              style={[styles.chip, { backgroundColor: palette.violetSoft }]}
            >
              <Text style={[styles.chipText, { color: palette.violet }]}>
                {t(activeTripConfig.alertMode)} ·{' '}
                {tripSnapshot.activeOutputLabel}
              </Text>
            </View>
            <View style={[styles.chip, { backgroundColor: palette.amberSoft }]}>
              <Text style={[styles.chipText, { color: palette.amber }]}>
                {formatNudgesLabel(activeTripConfig.nudges, t('off'))}
              </Text>
            </View>
          </View>

          <Pressable
            onPress={() => {
              playTapFeedback();
              stopTrip();
            }}
            style={[
              styles.stopBtn,
              shadows.roseGlow,
              { backgroundColor: palette.rose },
            ]}
          >
            <Text style={styles.stopBtnText}>{t('stop')}</Text>
          </Pressable>
        </View>
      </View>

      {/* Clean Minimal Wake Overlay (Zero fluff, zero uppercase tracked text) */}
      {showWakeOverlay ? (
        <View
          style={[
            styles.wakeOverlay,
            {
              backgroundColor: palette.canvas,
              paddingTop: Math.max(44, insets.top + 28),
              paddingBottom: Math.max(36, insets.bottom + 24),
            },
          ]}
        >
          <View style={styles.wakeTopRow}>
            <Text style={[styles.wakeBrand, { color: palette.inkMuted }]}>
              Himpil
            </Text>
            <View
              style={[
                styles.wakeRoutePill,
                { backgroundColor: palette.greenSoft },
              ]}
            >
              <Text style={[styles.wakeRouteText, { color: palette.green }]}>
                {tripSnapshot.activeOutputLabel}
              </Text>
            </View>
          </View>

          <View style={styles.wakeCenter}>
            <View
              style={[
                styles.orbOuter,
                { backgroundColor: palette.greenSoft },
              ]}
            >
              <Animated.View
                style={[
                  styles.orbPulse,
                  { borderColor: palette.green },
                  pulseStyle,
                ]}
              />
              <View
                style={[
                  styles.orbInner,
                  shadows.greenGlow,
                  { backgroundColor: palette.green },
                ]}
              >
                <Bell size={28} color="#FFFFFF" strokeWidth={2.3} />
              </View>
            </View>

            <Text
              style={[styles.wakeDestTitle, { color: palette.inkPrimary }]}
            >
              {activeTripConfig.destinationName}
            </Text>
          </View>

          {/* Slide to Stop Control */}
          <View
            onLayout={(e) => setTrackWidth(e.nativeEvent.layout.width)}
            style={[
              styles.slideTrack,
              { backgroundColor: palette.surfaceSubtle },
            ]}
          >
            <Text style={[styles.slideLabel, { color: palette.inkMuted }]}>
              {t('slideToStop')}
            </Text>
            <GestureDetector gesture={slideGesture}>
              <Animated.View
                style={[
                  styles.slideKnob,
                  shadows.greenGlow,
                  { backgroundColor: palette.green },
                  knobStyle,
                ]}
              >
                <ArrowRight size={20} color="#FFFFFF" strokeWidth={2.4} />
              </Animated.View>
            </GestureDetector>
          </View>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  topBar: {
    position: 'absolute',
    left: spacing.md,
    right: spacing.md,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    zIndex: 10,
  },
  backBtn: {
    width: 42,
    height: 42,
    borderRadius: 21,
    alignItems: 'center',
    justifyContent: 'center',
  },
  statusPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 16,
    paddingVertical: 9,
    borderRadius: radii.pill,
  },
  statusDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  statusText: {
    fontFamily: fonts.bold,
    fontSize: 12,
  },
  sheet: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    borderTopLeftRadius: 30,
    borderTopRightRadius: 30,
    paddingHorizontal: spacing.xl,
    paddingTop: 14,
    gap: 16,
  },
  handleBar: {
    width: 40,
    height: 4,
    borderRadius: 2,
    alignSelf: 'center',
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  headerText: {
    flex: 1,
  },
  destTitle: {
    fontFamily: fonts.bold,
    fontSize: 18,
    letterSpacing: -0.3,
  },
  etaRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 8,
    marginTop: 2,
  },
  etaText: {
    fontFamily: fonts.bold,
    fontSize: 24,
  },
  distText: {
    fontFamily: fonts.semiBold,
    fontSize: 14,
  },
  footerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  chipsWrap: {
    flex: 1,
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  chip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: radii.pill,
  },
  chipText: {
    fontFamily: fonts.bold,
    fontSize: 11,
  },
  stopBtn: {
    paddingHorizontal: 30,
    paddingVertical: 14,
    borderRadius: radii.pill,
  },
  stopBtnText: {
    fontFamily: fonts.bold,
    fontSize: 14,
    color: '#FFFFFF',
  },
  wakeOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    zIndex: 50,
    paddingHorizontal: 28,
    justifyContent: 'space-between',
  },
  wakeTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  wakeBrand: {
    fontFamily: fonts.bold,
    fontSize: 15,
  },
  wakeRoutePill: {
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: radii.pill,
  },
  wakeRouteText: {
    fontFamily: fonts.bold,
    fontSize: 12,
  },
  wakeCenter: {
    alignItems: 'center',
    gap: 24,
  },
  orbOuter: {
    width: 116,
    height: 116,
    borderRadius: 58,
    alignItems: 'center',
    justifyContent: 'center',
  },
  orbPulse: {
    position: 'absolute',
    width: 116,
    height: 116,
    borderRadius: 58,
    borderWidth: 3,
  },
  orbInner: {
    width: 68,
    height: 68,
    borderRadius: 34,
    alignItems: 'center',
    justifyContent: 'center',
  },
  wakeDestTitle: {
    fontFamily: fonts.bold,
    fontSize: 28,
    letterSpacing: -0.6,
    textAlign: 'center',
  },
  slideTrack: {
    height: 64,
    borderRadius: 32,
    padding: 6,
    justifyContent: 'center',
    position: 'relative',
  },
  slideLabel: {
    fontFamily: fonts.semiBold,
    fontSize: 14,
    textAlign: 'center',
  },
  slideKnob: {
    position: 'absolute',
    left: 6,
    top: 6,
    width: 52,
    height: 52,
    borderRadius: 26,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
