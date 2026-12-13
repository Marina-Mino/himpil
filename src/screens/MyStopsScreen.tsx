import {
  Briefcase,
  ChevronRight,
  GraduationCap,
  Home,
  MapPin,
  Pencil,
  Plus,
} from 'lucide-react-native';
import React from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { formatNudgesLabel } from '../i18n/translations';
import { useHimpilStore } from '../state/HimpilStore';
import { useHimpilTheme } from '../theme/ThemeContext';
import { fonts, radii, shadows, spacing } from '../theme/tokens';
import type { SavedStop } from '../types/himpil';

function StopBadgeIcon({ icon }: { icon: SavedStop['icon'] }) {
  const props = { size: 16, color: '#FFFFFF', strokeWidth: 2.3 };
  switch (icon) {
    case 'home':
      return <Home {...props} />;
    case 'work':
      return <Briefcase {...props} />;
    case 'school':
      return <GraduationCap {...props} />;
    default:
      return <MapPin {...props} />;
  }
}

/**
 * Screen 4: My Stops
 * - Top 'Create new stop' card
 * - Clean saved stop cards (multi-color circular badges, alert/nudge/route chips,
 *   zone summary beside larger green Start CTA, Edit icon, zero decorative bar)
 */
export function MyStopsScreen() {
  const { palette, t, formatDist, playTapFeedback } = useHimpilTheme();
  const insets = useSafeAreaInsets();
  const { savedStops, openSetup, startTrip, settings } = useHimpilStore();

  const handleStartStop = (stop: SavedStop) => {
    playTapFeedback();
    startTrip({
      stopId: stop.id,
      destinationName: stop.name,
      zone: stop.zone,
      alertMode: stop.alertMode,
      playOn: stop.playOn,
      nudges: stop.nudges,
      isDemoMode: settings.demoMode,
    });
  };

  return (
    <ScrollView
      style={[styles.root, { backgroundColor: palette.canvas }]}
      contentContainerStyle={[
        styles.content,
        { paddingTop: Math.max(20, insets.top + 14) },
      ]}
      showsVerticalScrollIndicator={false}
    >
      <View style={styles.headerRow}>
        <Text style={[styles.title, { color: palette.inkPrimary }]}>
          {t('myStops')}
        </Text>
        <View
          style={[
            styles.countPill,
            { backgroundColor: palette.surfaceSubtle },
          ]}
        >
          <Text style={[styles.countText, { color: palette.inkSecondary }]}>
            {savedStops.length} {t('savedCount')}
          </Text>
        </View>
      </View>

      {/* Create New Stop Card */}
      <Pressable
        onPress={() => {
          playTapFeedback();
          openSetup(null);
        }}
        style={[
          styles.createCard,
          shadows.card,
          { backgroundColor: palette.surfaceElevated },
        ]}
      >
        <View style={styles.createLeft}>
          <View
            style={[
              styles.createIconCircle,
              shadows.greenGlow,
              { backgroundColor: palette.green },
            ]}
          >
            <Plus size={18} color="#FFFFFF" strokeWidth={2.6} />
          </View>
          <Text style={[styles.createLabel, { color: palette.inkPrimary }]}>
            {t('createNewStop')}
          </Text>
        </View>
        <ChevronRight size={18} color={palette.inkMuted} strokeWidth={2.2} />
      </Pressable>

      {/* Saved Stops List */}
      <View style={styles.list}>
        {savedStops.map((stop) => {
          const zoneSummary =
            stop.zone.type === 'circle'
              ? `${t('circle')} · ${formatDist(stop.zone.radiusMeters)} · ${t(stop.zone.trigger)}`
              : `${t('polygon')} · ${stop.zone.vertices.length} pts`;

          const modeColors =
            stop.alertMode === 'notify'
              ? { bg: palette.blueSoft, text: palette.blue }
              : stop.alertMode === 'vibrate'
                ? { bg: palette.amberSoft, text: palette.amber }
                : { bg: palette.violetSoft, text: palette.violet };

          return (
            <View
              key={stop.id}
              style={[
                styles.stopCard,
                shadows.card,
                { backgroundColor: palette.surfaceElevated },
              ]}
            >
              <View style={styles.stopHeader}>
                <View style={styles.stopTitleLeft}>
                  <View
                    style={[
                      styles.iconCircle,
                      { backgroundColor: stop.accentColor },
                    ]}
                  >
                    <StopBadgeIcon icon={stop.icon} />
                  </View>
                  <Text
                    style={[styles.stopName, { color: palette.inkPrimary }]}
                    numberOfLines={1}
                  >
                    {stop.name}
                  </Text>
                </View>

                <Pressable
                  onPress={() => {
                    playTapFeedback();
                    openSetup(stop);
                  }}
                  style={[
                    styles.editBtn,
                    { backgroundColor: palette.surfaceSubtle },
                  ]}
                  accessibilityLabel={`Edit ${stop.name}`}
                >
                  <Pencil
                    size={14}
                    color={palette.inkSecondary}
                    strokeWidth={2.2}
                  />
                </Pressable>
              </View>

              <View style={styles.chipsRow}>
                <View style={[styles.chip, { backgroundColor: modeColors.bg }]}>
                  <Text style={[styles.chipText, { color: modeColors.text }]}>
                    {t(stop.alertMode)}
                  </Text>
                </View>
                <View
                  style={[
                    styles.chip,
                    { backgroundColor: palette.surfaceSubtle },
                  ]}
                >
                  <Text
                    style={[styles.chipText, { color: palette.inkSecondary }]}
                  >
                    {t('subtleNudge')}: {formatNudgesLabel(stop.nudges, t('off'))}
                  </Text>
                </View>
                <View
                  style={[
                    styles.chip,
                    { backgroundColor: palette.surfaceSubtle },
                  ]}
                >
                  <Text
                    style={[styles.chipText, { color: palette.inkSecondary }]}
                  >
                    {t(stop.playOn)}
                  </Text>
                </View>
              </View>

              {/* Zone summary beside larger green Start CTA */}
              <View style={styles.stopFooter}>
                <Text
                  style={[styles.zoneSummary, { color: palette.inkSecondary }]}
                  numberOfLines={1}
                >
                  {zoneSummary}
                </Text>
                <Pressable
                  onPress={() => handleStartStop(stop)}
                  style={[
                    styles.startBtn,
                    shadows.greenGlow,
                    { backgroundColor: palette.green },
                  ]}
                >
                  <Text style={styles.startBtnText}>{t('start')}</Text>
                </Pressable>
              </View>
            </View>
          );
        })}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  content: {
    paddingHorizontal: spacing.xl,
    paddingBottom: 36,
    gap: 16,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  title: {
    fontFamily: fonts.bold,
    fontSize: 26,
    letterSpacing: -0.5,
  },
  countPill: {
    paddingHorizontal: 11,
    paddingVertical: 5,
    borderRadius: radii.pill,
  },
  countText: {
    fontFamily: fonts.bold,
    fontSize: 12,
  },
  createCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 16,
    borderRadius: radii.md,
  },
  createLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
  },
  createIconCircle: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  createLabel: {
    fontFamily: fonts.bold,
    fontSize: 15,
  },
  list: {
    gap: 14,
  },
  stopCard: {
    padding: 16,
    borderRadius: radii.md,
    gap: 12,
  },
  stopHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  stopTitleLeft: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  iconCircle: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stopName: {
    flex: 1,
    fontFamily: fonts.bold,
    fontSize: 16,
    letterSpacing: -0.2,
  },
  editBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
  },
  chipsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  chip: {
    paddingHorizontal: 11,
    paddingVertical: 5,
    borderRadius: radii.pill,
  },
  chipText: {
    fontFamily: fonts.bold,
    fontSize: 11,
  },
  stopFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    paddingTop: 4,
  },
  zoneSummary: {
    flex: 1,
    fontFamily: fonts.semiBold,
    fontSize: 12,
  },
  startBtn: {
    paddingHorizontal: 28,
    paddingVertical: 12,
    borderRadius: radii.pill,
  },
  startBtnText: {
    fontFamily: fonts.bold,
    fontSize: 14,
    color: '#FFFFFF',
  },
});
