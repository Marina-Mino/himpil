import { createAudioPlayer, type AudioPlayer } from 'expo-audio';
import * as Haptics from 'expo-haptics';
import React, { createContext, useCallback, useContext, useMemo, useRef } from 'react';
import { useColorScheme } from 'react-native';
import {
  formatDistance,
  translate,
  type TranslationKey,
} from '../i18n/translations';
import type { AppSettings } from '../types/himpil';
import { resolveThemePalette, type ThemePalette } from './tokens';

const CLICK_SOUND_ASSET = require('../../assets/sounds/click.wav');

export interface ThemeContextValue {
  palette: ThemePalette;
  isDark: boolean;
  t: (key: TranslationKey) => string;
  formatDist: (meters: number) => string;
  playTapFeedback: () => void;
}

const ThemeContext = createContext<ThemeContextValue | null>(null);

export interface ThemeProviderProps {
  settings: AppSettings;
  children: React.ReactNode;
}

export function ThemeProvider({ settings, children }: ThemeProviderProps) {
  const systemScheme = useColorScheme();
  const clickPlayerRef = useRef<AudioPlayer | null>(null);

  const isDark =
    settings.theme === 'dark' ||
    (settings.theme === 'system' && systemScheme === 'dark');

  const palette = useMemo(
    () => resolveThemePalette(isDark, settings.colorblind),
    [isDark, settings.colorblind]
  );

  const t = useCallback(
    (key: TranslationKey) => translate(settings.language, key),
    [settings.language]
  );

  const formatDist = useCallback(
    (meters: number) => formatDistance(meters, settings.units),
    [settings.units]
  );

  const playTapFeedback = useCallback(() => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    try {
      if (!clickPlayerRef.current) {
        clickPlayerRef.current = createAudioPlayer(CLICK_SOUND_ASSET);
        clickPlayerRef.current.volume = 0.25;
      }
      const player = clickPlayerRef.current;
      player.seekTo(0).catch(() => {});
      player.play();
    } catch {
      // Safe fallback in environments without native audio
    }
  }, []);

  const value = useMemo<ThemeContextValue>(
    () => ({ palette, isDark, t, formatDist, playTapFeedback }),
    [palette, isDark, t, formatDist, playTapFeedback]
  );

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useHimpilTheme(): ThemeContextValue {
  const ctx = useContext(ThemeContext);
  if (!ctx) {
    throw new Error('useHimpilTheme must be used inside ThemeProvider');
  }
  return ctx;
}
