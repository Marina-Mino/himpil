import { ArrowRight, MapPin, Navigation, Search } from 'lucide-react-native';
import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { HimpilMap } from '../components/map/HimpilMap';
import { GlowPillButton } from '../components/ui/GlowPillButton';
import { useHimpilStore } from '../state/HimpilStore';
import { useHimpilTheme } from '../theme/ThemeContext';
import { fonts, radii, shadows, spacing } from '../theme/tokens';

/**
 * Screen 1: Uncluttered Dashboard
 * - Full-bleed live map centered on current location
 * - Floating current location pill + search trigger at top
 * - Idle: clean leaf-green 'Start Trip' CTA
 * - Active trip: compact trip card + bold red 'Stop' button
 */
export interface DashboardScreenProps {
  showMap?: boolean;
}

export function DashboardScreen({ showMap = true }: DashboardScreenProps) {
  const { palette, t, formatDist, playTapFeedback } = useHimpilTheme();
  const insets = useSafeAreaInsets();
  const {
    currentLocation,
    currentLocationLabel,
    activeTripConfig,
    tripSnapshot,
    openSetup,
    openTripView,
    stopTrip,
  } = useHimpilStore();

  const isTripActive = activeTripConfig !== null && tripSnapshot.phase !== 'idle';

  return (
    <View style={[styles.root, { backgroundColor: palette.canvas }]}>
      {showMap ? (
        <HimpilMap
          center={tripSnapshot.currentPosition ?? currentLocation}
          zoom={14}
          userPosition={tripSnapshot.currentPosition ?? currentLocation}
          zone={isTripActive ? activeTripConfig.zone : null}
          routeCoords={isTripActive ? tripSnapshot.routeCoords : []}
          interactive={false}
        />
      ) : null}

      {/* Top Current Location Bar */}
      <View
        style={[
          styles.topBar,
          { top: Math.max(16, insets.top + 10) },
        ]}
      >
        <View
          style={[
            styles.locationCard,
            shadows.card,
            { backgroundColor: palette.surfaceElevated },
          ]}
        >
          <View
            style={[styles.locBadge, { backgroundColor: palette.blue }]}
          >
            <Navigation size={15} color="#FFFFFF" strokeWidth={2.4} />
          </View>
          <View style={styles.locTextWrap}>
            <Text style={[styles.locCaption, { color: palette.inkMuted }]}>
              {t('currentLocation')}
            </Text>
            <Text
              style={[styles.locTitle, { color: palette.inkPrimary }]}
              numberOfLines={1}
            >
              {currentLocationLabel}
            </Text>
          </View>
        </View>

        <Pressable
          onPress={() => {
            playTapFeedback();
            openSetup();
          }}
          style={[
            styles.searchBtn,
            shadows.card,
            { backgroundColor: palette.surfaceElevated },
          ]}
          accessibilityLabel="Search destination"
        >
          <Search size={19} color={palette.inkPrimary} strokeWidth={2.2} />
        </Pressable>
      </View>

      {/* Bottom Floating CTA or Active Trip Card */}
      <View style={styles.bottomArea}>
        {!isTripActive ? (
          <View style={styles.idleCtaWrap}>
            <GlowPillButton
              label={t('startTrip')}
              icon={
                <ArrowRight
                  size={19}
                  color={palette.green}
                  strokeWidth={2.5}
                />
              }
              onPress={() => {
                playTapFeedback();
                openSetup();
              }}
            />
          </View>
        ) : (
          <View
            style={[
              styles.activeCard,
              shadows.card,
              { backgroundColor: palette.surfaceElevated },
            ]}
          >
            <Pressable
              onPress={() => {
                playTapFeedback();
                openTripView();
              }}
              style={styles.activeInfo}
            >
              <View
                style={[styles.activeBadge, { backgroundColor: palette.green }]}
              >
                <MapPin size={17} color="#FFFFFF" strokeWidth={2.3} />
              </View>
              <View style={styles.activeTextCol}>
                <Text
                  style={[styles.activeDest, { color: palette.inkPrimary }]}
                  numberOfLines={1}
                >
                  {activeTripConfig.destinationName}
                </Text>
                <Text
                  style={[styles.activeMeta, { color: palette.inkSecondary }]}
                  numberOfLines={1}
                >
                  {tripSnapshot.phase === 'arrived'
                    ? t('arrived')
                    : `${Math.max(1, Math.ceil(tripSnapshot.etaMinutes ?? 1))} min`}{' '}
                  · {formatDist(tripSnapshot.distanceMeters ?? 0)} ·{' '}
                  {tripSnapshot.activeOutputLabel}
                </Text>
              </View>
            </Pressable>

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
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  topBar: {
    position: 'absolute',
    left: spacing.lg,
    right: spacing.lg,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  locationCard: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: radii.md,
  },
  locBadge: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
  },
  locTextWrap: {
    flex: 1,
  },
  locCaption: {
    fontFamily: fonts.medium,
    fontSize: 11,
  },
  locTitle: {
    fontFamily: fonts.bold,
    fontSize: 13,
    marginTop: 1,
  },
  searchBtn: {
    width: 46,
    height: 46,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  bottomArea: {
    position: 'absolute',
    left: spacing.lg,
    right: spacing.lg,
    bottom: spacing.lg,
  },
  idleCtaWrap: {
    alignItems: 'center',
  },
  activeCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    padding: 16,
    borderRadius: radii.md,
  },
  activeInfo: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  activeBadge: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: 'center',
    justifyContent: 'center',
  },
  activeTextCol: {
    flex: 1,
    gap: 2,
  },
  activeDest: {
    fontFamily: fonts.bold,
    fontSize: 15,
  },
  activeMeta: {
    fontFamily: fonts.medium,
    fontSize: 12,
  },
  stopBtn: {
    paddingHorizontal: 22,
    paddingVertical: 12,
    borderRadius: radii.pill,
  },
  stopBtnText: {
    fontFamily: fonts.bold,
    fontSize: 13,
    color: '#FFFFFF',
  },
});
