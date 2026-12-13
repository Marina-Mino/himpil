import { Check, ChevronDown } from 'lucide-react-native';
import React, { useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AnimatedSwitch } from '../components/ui/AnimatedSwitch';
import { SlidingSegmentedControl } from '../components/ui/SlidingSegmentedControl';
import { SUPPORTED_LANGUAGES } from '../i18n/translations';
import { useHimpilStore } from '../state/HimpilStore';
import { useHimpilTheme } from '../theme/ThemeContext';
import {
  fonts,
  radii,
  shadows,
  spacing,
  type ColorblindMode,
  type ThemeMode,
} from '../theme/tokens';
import type { DistanceUnit } from '../types/himpil';

/**
 * Screen 6: Settings
 * - Live Theme (Light / Charcoal Dark / System)
 * - Live Colorblind Mode (Off / Blue-Amber / Teal-Rose)
 * - Centered 5-Language Popup Dropdown (English, Tagalog, Español, 中文, हिन्दी)
 * - Live Distance Units (km / m vs mi / ft)
 * - Demo Ride Mode & Keep Screen Awake toggles
 */
export function SettingsScreen() {
  const { palette, t, playTapFeedback } = useHimpilTheme();
  const insets = useSafeAreaInsets();
  const { settings, updateSettings } = useHimpilStore();
  const [langModalOpen, setLangModalOpen] = useState(false);

  const currentLang =
    SUPPORTED_LANGUAGES.find((l) => l.id === settings.language) ??
    SUPPORTED_LANGUAGES[0];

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
        {t('settings')}
      </Text>

      {/* Appearance & Accessibility */}
      <View
        style={[
          styles.card,
          shadows.card,
          { backgroundColor: palette.surfaceElevated },
        ]}
      >
        <View style={styles.fieldGroup}>
          <Text style={[styles.fieldLabel, { color: palette.inkSecondary }]}>
            {t('appTheme')}
          </Text>
          <SlidingSegmentedControl<ThemeMode>
            value={settings.theme}
            onChange={(theme) => updateSettings({ theme })}
            activeColor={palette.green}
            options={[
              { value: 'light', label: t('light') },
              { value: 'dark', label: t('dark') },
              { value: 'system', label: t('system') },
            ]}
          />
        </View>

        <View
          style={[
            styles.subBlock,
            { borderTopColor: palette.borderHairline },
          ]}
        >
          <Text style={[styles.fieldLabel, { color: palette.inkSecondary }]}>
            {t('colorblindMode')}
          </Text>
          <SlidingSegmentedControl<ColorblindMode>
            value={settings.colorblind}
            onChange={(colorblind) => updateSettings({ colorblind })}
            activeColor={palette.violet}
            options={[
              { value: 'off', label: t('off') },
              { value: 'deutan', label: 'Blue-Amber' },
              { value: 'tritan', label: 'Teal-Rose' },
            ]}
          />
        </View>
      </View>

      {/* Language Popup Dropdown & Units */}
      <View
        style={[
          styles.card,
          shadows.card,
          { backgroundColor: palette.surfaceElevated },
        ]}
      >
        <View style={styles.rowBetween}>
          <Text style={[styles.fieldLabel, { color: palette.inkSecondary }]}>
            {t('language')}
          </Text>
          <Pressable
            onPress={() => {
              playTapFeedback();
              setLangModalOpen(true);
            }}
            style={[
              styles.dropdownTrigger,
              { backgroundColor: palette.surfaceSubtle },
            ]}
          >
            <Text style={[styles.dropdownText, { color: palette.inkPrimary }]}>
              {currentLang.label}
            </Text>
            <ChevronDown size={14} color={palette.inkMuted} strokeWidth={2.4} />
          </Pressable>
        </View>

        <View
          style={[
            styles.subBlock,
            { borderTopColor: palette.borderHairline },
          ]}
        >
          <Text style={[styles.fieldLabel, { color: palette.inkSecondary }]}>
            {t('distanceUnits')}
          </Text>
          <SlidingSegmentedControl<DistanceUnit>
            value={settings.units}
            onChange={(units) => updateSettings({ units })}
            activeColor={palette.green}
            options={[
              { value: 'metric', label: 'km / m' },
              { value: 'imperial', label: 'mi / ft' },
            ]}
          />
        </View>
      </View>

      {/* Ride & Demo Preferences */}
      <View
        style={[
          styles.card,
          shadows.card,
          { backgroundColor: palette.surfaceElevated },
        ]}
      >
        <View style={styles.rowBetween}>
          <View style={styles.switchTextCol}>
            <Text style={[styles.rowTitle, { color: palette.inkPrimary }]}>
              {t('demoRideMode')}
            </Text>
            <Text style={[styles.rowSub, { color: palette.inkMuted }]}>
              {t('demoRideSub')}
            </Text>
          </View>
          <AnimatedSwitch
            value={settings.demoMode}
            onValueChange={(demoMode) => updateSettings({ demoMode })}
            activeColor={palette.green}
          />
        </View>

        <View
          style={[
            styles.rowBetweenBorder,
            { borderTopColor: palette.borderHairline },
          ]}
        >
          <Text style={[styles.rowTitle, { color: palette.inkPrimary }]}>
            {t('keepScreenAwake')}
          </Text>
          <AnimatedSwitch
            value={settings.keepAwake}
            onValueChange={(keepAwake) => updateSettings({ keepAwake })}
            activeColor={palette.green}
          />
        </View>
      </View>

      {/* Centered 5-Language Popup Dropdown */}
      <Modal
        visible={langModalOpen}
        transparent
        animationType="fade"
        onRequestClose={() => setLangModalOpen(false)}
      >
        <Pressable
          style={styles.modalBackdrop}
          onPress={() => setLangModalOpen(false)}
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
                {t('language')}
              </Text>
              <Pressable
                onPress={() => {
                  playTapFeedback();
                  setLangModalOpen(false);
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

            <View style={styles.langList}>
              {SUPPORTED_LANGUAGES.map((lang) => {
                const active = lang.id === settings.language;
                return (
                  <Pressable
                    key={lang.id}
                    onPress={() => {
                      playTapFeedback();
                      updateSettings({ language: lang.id });
                      setLangModalOpen(false);
                    }}
                    style={[
                      styles.langRow,
                      {
                        backgroundColor: active
                          ? palette.green
                          : palette.surfaceSubtle,
                      },
                    ]}
                  >
                    <Text
                      style={[
                        styles.langLabel,
                        { color: active ? '#FFFFFF' : palette.inkPrimary },
                      ]}
                    >
                      {lang.label}{' '}
                      <Text
                        style={[
                          styles.langNative,
                          {
                            color: active
                              ? 'rgba(255,255,255,0.82)'
                              : palette.inkMuted,
                          },
                        ]}
                      >
                        · {lang.native}
                      </Text>
                    </Text>
                    {active ? (
                      <Check size={16} color="#FFFFFF" strokeWidth={2.8} />
                    ) : null}
                  </Pressable>
                );
              })}
            </View>
          </Pressable>
        </Pressable>
      </Modal>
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
    gap: 16,
  },
  pageTitle: {
    fontFamily: fonts.bold,
    fontSize: 26,
    letterSpacing: -0.5,
  },
  card: {
    borderRadius: radii.md,
    padding: 16,
    gap: 14,
  },
  fieldGroup: {
    gap: 8,
  },
  subBlock: {
    paddingTop: 14,
    borderTopWidth: 1,
    gap: 8,
  },
  fieldLabel: {
    fontFamily: fonts.semiBold,
    fontSize: 12,
  },
  rowBetween: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  rowBetweenBorder: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    paddingTop: 14,
    borderTopWidth: 1,
  },
  switchTextCol: {
    flex: 1,
    gap: 2,
  },
  rowTitle: {
    fontFamily: fonts.bold,
    fontSize: 13,
  },
  rowSub: {
    fontFamily: fonts.regular,
    fontSize: 12,
  },
  dropdownTrigger: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: radii.pill,
  },
  dropdownText: {
    fontFamily: fonts.bold,
    fontSize: 12,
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
  langList: {
    gap: 8,
  },
  langRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 16,
  },
  langLabel: {
    fontFamily: fonts.bold,
    fontSize: 13,
  },
  langNative: {
    fontFamily: fonts.medium,
    fontSize: 12,
  },
});
