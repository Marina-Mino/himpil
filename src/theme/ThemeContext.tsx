import { useAudioPlayer } from 'expo-audio';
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
  const clickPlayer = useAudioPlayer(CLICK_SOUND_ASSET);
  const lastClickMsRef = useRef(0);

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

  /**
   * Sound-only crisp tap click (zero haptic vibration on UI taps).
   * Throttled and guarded so rapid taps never stall Android Media3.
   */
  const playTapFeedback = useCallback(() => {
    const now = Date.now();
    if (now - lastClickMsRef.current < 45) return;
    lastClickMsRef.current = now;

    try {
      if (!clickPlayer.isLoaded) return;
      clickPlayer.volume = 0.35;
      clickPlayer.seekTo(0).catch(() => {});
      clickPlayer.play();
    } catch {
      // Safe no-op if audio player is busy
    }
  }, [clickPlayer]);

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
