import { Bell, MessageSquare, Smartphone } from 'lucide-react-native';
import React, { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AnimatedSwitch } from '../components/ui/AnimatedSwitch';
import { HimpilSlider } from '../components/ui/HimpilSlider';
import { SlidingSegmentedControl } from '../components/ui/SlidingSegmentedControl';
import {
  ALARM_SOUNDS,
  previewAlarmSound,
} from '../services/alertController';
import { useHimpilStore } from '../state/HimpilStore';
import { useHimpilTheme } from '../theme/ThemeContext';
import { fonts, radii, shadows, spacing } from '../theme/tokens';
import type {
  DisconnectBehavior,
  NotifyStyle,
  VibrateDuration,
} from '../types/himpil';

const NOTIFY_STYLES: Array<{ id: NotifyStyle; label: string }> = [
  { id: 'banner', label: 'Banner card' },
  { id: 'live', label: 'Live progress' },
  { id: 'minimal', label: 'Quiet pill' },
];

const DISCONNECT_OPTIONS: Array<{ id: DisconnectBehavior; label: string }> = [
  { id: 'vibrate', label: 'Switch to strong vibration' },
  { id: 'warn_silent', label: 'Brief warning vibrate, stay silent' },
  { id: 'soft_speaker', label: 'Vibrate 10s, then soft speaker' },
];

/**
 * Screen 5: Alarms
 * - Distinct colored section headers + subtle separators for Notify, Vibrate, and Alarm
 * - Visual notification card previews
 * - Vibrate duration + 'Slide to stop' toggle
 * - 5 real playable WAV alarm sounds with 'Test' button, Volume slider, and mid-ride earphone disconnect options
 */
export function AlarmsScreen() {
  const { palette, t, playTapFeedback } = useHimpilTheme();
  const insets = useSafeAreaInsets();
  const { alarmPrefs, updateAlarmPrefs } = useHimpilStore();
  const [testingSound, setTestingSound] = useState(false);

  const handleTestSound = async () => {
    setTestingSound(true);
    await previewAlarmSound(alarmPrefs.soundId, alarmPrefs.volume);
    setTimeout(() => setTestingSound(false), 900);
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
      <Text style={[styles.pageTitle, { color: palette.inkPrimary }]}>
        {t('alarms')}
      </Text>

      {/* Section 1: NOTIFY (Sky Blue) */}
      <View style={styles.section}>
        <View style={styles.sectionHeader}>
          <View
            style={[styles.sectionBadge, { backgroundColor: palette.blue }]}
          >
            <MessageSquare size={15} color="#FFFFFF" strokeWidth={2.3} />
          </View>
          <Text style={[styles.sectionTitle, { color: palette.inkPrimary }]}>
            {t('notify')}
          </Text>
        </View>

        <View style={styles.notifyList}>
          {NOTIFY_STYLES.map((item) => {
            const active = alarmPrefs.notifyStyle === item.id;
            return (
              <Pressable
                key={item.id}
                onPress={() => {
                  playTapFeedback();
                  updateAlarmPrefs({ notifyStyle: item.id });
                }}
                style={[
                  styles.card,
                  shadows.card,
                  {
                    backgroundColor: palette.surfaceElevated,
                    borderWidth: active ? 2 : 0,
                    borderColor: palette.blue,
                  },
                ]}
              >
                <View style={styles.notifyHeader}>
                  <Text
                    style={[styles.cardLabel, { color: palette.inkPrimary }]}
                  >
                    {item.label}
                  </Text>
                  <View
                    style={[
                      styles.radioOuter,
                      {
                        borderColor: active
                          ? palette.blue
                          : palette.borderHairline,
                      },
                    ]}
                  >
                    {active ? (
                      <View
                        style={[
                          styles.radioInner,
                          { backgroundColor: palette.blue },
                        ]}
                      />
                    ) : null}
                  </View>
                </View>

                {/* Visual Notification Style Preview */}
                <View
                  style={[
                    styles.notifPreviewBox,
                    { backgroundColor: palette.surfaceSubtle },
                  ]}
                >
                  <View style={styles.notifPreviewTop}>
                    <Text
                      style={[
                        styles.notifPreviewTitle,
                        { color: palette.inkPrimary },
                      ]}
                    >
                      Himpil · Ayala Station
                    </Text>
                    <Text
                      style={[styles.notifPreviewEta, { color: palette.blue }]}
                    >
                      2 min
                    </Text>
                  </View>
                  {item.id === 'live' ? (
                    <View
                      style={[
                        styles.notifBarTrack,
                        { backgroundColor: palette.surfaceMuted },
                      ]}
                    >
                      <View
                        style={[
                          styles.notifBarFill,
                          { backgroundColor: palette.blue },
                        ]}
                      />
                    </View>
                  ) : null}
                  {item.id === 'banner' ? (
                    <Text
                      style={[
                        styles.notifPreviewSub,
                        { color: palette.inkSecondary },
                      ]}
                    >
                      450 m away · Tap Stop to end
                    </Text>
                  ) : null}
                </View>
              </Pressable>
            );
          })}
        </View>
      </View>

      <View
        style={[styles.divider, { backgroundColor: palette.borderHairline }]}
      />

      {/* Section 2: VIBRATE (Warm Amber) */}
      <View style={styles.section}>
        <View style={styles.sectionHeader}>
          <View
            style={[styles.sectionBadge, { backgroundColor: palette.amber }]}
          >
            <Smartphone size={15} color="#FFFFFF" strokeWidth={2.3} />
          </View>
          <Text style={[styles.sectionTitle, { color: palette.inkPrimary }]}>
            {t('vibrate')}
          </Text>
        </View>

        <View
          style={[
            styles.card,
            shadows.card,
            { backgroundColor: palette.surfaceElevated },
          ]}
        >
          <View style={styles.fieldGroup}>
            <Text style={[styles.fieldLabel, { color: palette.inkSecondary }]}>
              {t('duration')}
            </Text>
            <SlidingSegmentedControl<VibrateDuration>
              value={alarmPrefs.vibrateDuration}
              onChange={(vibrateDuration) =>
                updateAlarmPrefs({ vibrateDuration })
              }
              activeColor={palette.amber}
              options={[
                { value: '3s', label: '3s' },
                { value: '10s', label: '10s' },
                { value: '30s', label: '30s' },
                { value: 'loop', label: 'Loop' },
              ]}
            />
          </View>

          <View
            style={[
              styles.rowBorderTop,
              { borderTopColor: palette.borderHairline },
            ]}
          >
            <Text style={[styles.rowTitle, { color: palette.inkPrimary }]}>
              {t('slideToStop')}
            </Text>
            <AnimatedSwitch
              value={alarmPrefs.vibrateSlideToStop}
              onValueChange={(vibrateSlideToStop) =>
                updateAlarmPrefs({ vibrateSlideToStop })
              }
              activeColor={palette.amber}
            />
          </View>
        </View>
      </View>

      <View
        style={[styles.divider, { backgroundColor: palette.borderHairline }]}
      />

      {/* Section 3: ALARM (Vivid Violet) */}
      <View style={styles.section}>
        <View style={styles.sectionHeader}>
          <View
            style={[styles.sectionBadge, { backgroundColor: palette.violet }]}
          >
            <Bell size={15} color="#FFFFFF" strokeWidth={2.3} />
          </View>
          <Text style={[styles.sectionTitle, { color: palette.inkPrimary }]}>
            {t('alarm')}
          </Text>
        </View>

        <View
          style={[
            styles.card,
            shadows.card,
            { backgroundColor: palette.surfaceElevated },
          ]}
        >
          {/* 5 Alarm Sounds + Test Button */}
          <View style={styles.fieldGroup}>
            <View style={styles.soundHeaderRow}>
              <Text
                style={[styles.fieldLabel, { color: palette.inkSecondary }]}
              >
                {t('sound')}
              </Text>
              <Pressable
                onPress={handleTestSound}
                style={[styles.testBtn, { backgroundColor: palette.violet }]}
              >
                <Text style={styles.testBtnText}>
                  {testingSound ? t('playing') : t('test')}
                </Text>
              </Pressable>
            </View>

            <View style={styles.optionsCol}>
              {ALARM_SOUNDS.map((s) => {
                const active = alarmPrefs.soundId === s.id;
                return (
                  <Pressable
                    key={s.id}
                    onPress={() => {
                      playTapFeedback();
                      updateAlarmPrefs({ soundId: s.id });
                    }}
                    style={[
                      styles.optionRow,
                      {
                        backgroundColor: active
                          ? palette.violetSoft
                          : palette.surfaceSubtle,
                      },
                    ]}
                  >
                    <Text
                      style={[
                        styles.optionText,
                        {
                          color: active ? palette.violet : palette.inkPrimary,
                        },
                      ]}
                    >
                      {s.name}
                    </Text>
                    {active ? (
                      <View
                        style={[
                          styles.selectedDot,
                          { backgroundColor: palette.violet },
                        ]}
                      />
                    ) : null}
                  </Pressable>
                );
              })}
            </View>
          </View>

          {/* Volume Slider */}
          <View
            style={[
              styles.sectionSubBlock,
              { borderTopColor: palette.borderHairline },
            ]}
          >
            <View style={styles.soundHeaderRow}>
              <Text
                style={[styles.fieldLabel, { color: palette.inkSecondary }]}
              >
                {t('volume')}
              </Text>
              <Text style={[styles.volValue, { color: palette.inkPrimary }]}>
                {alarmPrefs.volume}%
              </Text>
            </View>
            <HimpilSlider
              value={alarmPrefs.volume}
              min={10}
              max={100}
              step={5}
              accentColor={palette.violet}
              onChange={(volume) => updateAlarmPrefs({ volume })}
            />
          </View>

          {/* Mid-Ride Earphone Disconnect Behavior */}
          <View
            style={[
              styles.sectionSubBlock,
              { borderTopColor: palette.borderHairline },
            ]}
          >
            <Text style={[styles.fieldLabel, { color: palette.inkSecondary }]}>
              {t('earphonesUnplug')}
            </Text>
            <View style={styles.optionsCol}>
              {DISCONNECT_OPTIONS.map((opt) => {
                const active = alarmPrefs.disconnectBehavior === opt.id;
                return (
                  <Pressable
                    key={opt.id}
                    onPress={() => {
                      playTapFeedback();
                      updateAlarmPrefs({ disconnectBehavior: opt.id });
                    }}
                    style={[
                      styles.optionRow,
                      {
                        backgroundColor: active
                          ? palette.violetSoft
                          : palette.surfaceSubtle,
                      },
                    ]}
                  >
                    <Text
                      style={[
                        styles.optionText,
                        {
                          color: active ? palette.violet : palette.inkPrimary,
                        },
                      ]}
                    >
                      {opt.label}
                    </Text>
                    {active ? (
                      <View
                        style={[
                          styles.selectedDot,
                          { backgroundColor: palette.violet },
                        ]}
                      />
                    ) : null}
                  </Pressable>
                );
              })}
            </View>
          </View>

          {/* Related Audio Switches */}
          <View
            style={[
              styles.sectionSubBlock,
              { borderTopColor: palette.borderHairline, gap: 14 },
            ]}
          >
            <View style={styles.switchRow}>
              <Text style={[styles.rowTitle, { color: palette.inkPrimary }]}>
                {t('gradualFadeIn')}
              </Text>
              <AnimatedSwitch
                value={alarmPrefs.gradualFadeIn}
                onValueChange={(gradualFadeIn) =>
                  updateAlarmPrefs({ gradualFadeIn })
                }
                activeColor={palette.violet}
              />
            </View>
            <View style={styles.switchRow}>
              <Text style={[styles.rowTitle, { color: palette.inkPrimary }]}>
                {t('vibrateWithAlarm')}
              </Text>
              <AnimatedSwitch
                value={alarmPrefs.vibrateWithAlarm}
                onValueChange={(vibrateWithAlarm) =>
                  updateAlarmPrefs({ vibrateWithAlarm })
                }
                activeColor={palette.violet}
              />
            </View>
          </View>
        </View>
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
    paddingBottom: 40,
    gap: 22,
  },
  pageTitle: {
    fontFamily: fonts.bold,
    fontSize: 26,
    letterSpacing: -0.5,
  },
  section: {
    gap: 12,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  sectionBadge: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sectionTitle: {
    fontFamily: fonts.bold,
    fontSize: 19,
    letterSpacing: -0.3,
  },
  divider: {
    height: 1,
    width: '100%',
  },
  notifyList: {
    gap: 10,
  },
  card: {
    borderRadius: radii.md,
    padding: 16,
    gap: 14,
  },
  notifyHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  cardLabel: {
    fontFamily: fonts.bold,
    fontSize: 13,
  },
  radioOuter: {
    width: 18,
    height: 18,
    borderRadius: 9,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  radioInner: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  notifPreviewBox: {
    borderRadius: 14,
    paddingHorizontal: 12,
    paddingVertical: 10,
    gap: 6,
  },
  notifPreviewTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  notifPreviewTitle: {
    fontFamily: fonts.bold,
    fontSize: 12,
  },
  notifPreviewEta: {
    fontFamily: fonts.bold,
    fontSize: 12,
  },
  notifPreviewSub: {
    fontFamily: fonts.regular,
    fontSize: 11,
  },
  notifBarTrack: {
    height: 5,
    borderRadius: 3,
    overflow: 'hidden',
  },
  notifBarFill: {
    height: '100%',
    width: '74%',
    borderRadius: 3,
  },
  fieldGroup: {
    gap: 8,
  },
  fieldLabel: {
    fontFamily: fonts.semiBold,
    fontSize: 12,
  },
  rowBorderTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 12,
    borderTopWidth: 1,
  },
  sectionSubBlock: {
    paddingTop: 12,
    borderTopWidth: 1,
    gap: 8,
  },
  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  rowTitle: {
    fontFamily: fonts.bold,
    fontSize: 13,
  },
  soundHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  testBtn: {
    paddingHorizontal: 16,
    paddingVertical: 6,
    borderRadius: radii.pill,
  },
  testBtnText: {
    fontFamily: fonts.bold,
    fontSize: 12,
    color: '#FFFFFF',
  },
  optionsCol: {
    gap: 6,
  },
  optionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    paddingVertical: 11,
    borderRadius: 14,
  },
  optionText: {
    fontFamily: fonts.semiBold,
    fontSize: 12,
    flex: 1,
  },
  selectedDot: {
    width: 9,
    height: 9,
    borderRadius: 5,
    marginLeft: 8,
  },
  volValue: {
    fontFamily: fonts.bold,
    fontSize: 12,
  },
});
