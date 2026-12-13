import { Platform, type ViewStyle } from 'react-native';

export type ThemeMode = 'light' | 'dark' | 'system';
export type ColorblindMode = 'off' | 'deutan' | 'tritan';

export interface ThemePalette {
  canvas: string;
  surfaceElevated: string;
  surfaceSubtle: string;
  surfaceMuted: string;
  borderHairline: string;
  dragHandle: string;

  inkPrimary: string;
  inkSecondary: string;
  inkMuted: string;
  inkOnAccent: string;

  // Signature Primary Green (Start Trip / Start ->)
  green: string;
  greenPressed: string;
  greenSoft: string;
  greenBorder: string;

  // Curated Multi-Color Semantic Accents (Inspo #2 badges, zones, sections)
  blue: string;
  blueSoft: string;
  amber: string;
  amberSoft: string;
  violet: string;
  violetSoft: string;
  rose: string; // Pink-red for Save heart, Unplugged warning, bold Stop CTA
  roseSoft: string;
  coralMuted: string;
}

/**
 * Crisp Light Palette (Inspo #2 pure white + rich multi-color accents)
 */
export const lightColors: ThemePalette = {
  canvas: '#FFFFFF',
  surfaceElevated: '#FFFFFF',
  surfaceSubtle: '#F6F8FB',
  surfaceMuted: '#EBEEF4',
  borderHairline: '#E9EEF5',
  dragHandle: '#D9E0EA',

  inkPrimary: '#1A2232',
  inkSecondary: '#5F6B80',
  inkMuted: '#94A0B4',
  inkOnAccent: '#FFFFFF',

  green: '#58C456',
  greenPressed: '#45B043',
  greenSoft: '#E9F8E9',
  greenBorder: '#43AD41',

  blue: '#3B82F6',
  blueSoft: '#EBF3FF',
  amber: '#F5B82E',
  amberSoft: '#FFF6DB',
  violet: '#7C4DFF',
  violetSoft: '#F1ECFF',
  rose: '#F43F5E',
  roseSoft: '#FFE8EE',
  coralMuted: '#F5B8C2',
};

/**
 * Refined Charcoal Graphite Dark Palette (clean, high-contrast OLED feel)
 */
export const darkColors: ThemePalette = {
  canvas: '#0B0B0E',
  surfaceElevated: '#16161C',
  surfaceSubtle: '#1E1E26',
  surfaceMuted: '#272732',
  borderHairline: '#282834',
  dragHandle: '#3B3B4A',

  inkPrimary: '#F7F7FA',
  inkSecondary: '#A2A2B2',
  inkMuted: '#6E6E80',
  inkOnAccent: '#FFFFFF',

  green: '#5CD05A',
  greenPressed: '#4AB848',
  greenSoft: 'rgba(92, 208, 90, 0.16)',
  greenBorder: '#5CD05A',

  blue: '#60A5FA',
  blueSoft: 'rgba(96, 165, 250, 0.16)',
  amber: '#FBBF24',
  amberSoft: 'rgba(251, 191, 36, 0.16)',
  violet: '#A78BFA',
  violetSoft: 'rgba(167, 139, 250, 0.16)',
  rose: '#FB4F6D',
  roseSoft: 'rgba(251, 79, 109, 0.18)',
  coralMuted: '#854D58',
};

/**
 * Apply Colorblind-safe overrides while preserving crisp surface clarity.
 */
export function resolveThemePalette(
  isDark: boolean,
  colorblind: ColorblindMode = 'off'
): ThemePalette {
  const base = isDark ? { ...darkColors } : { ...lightColors };
  if (colorblind === 'deutan') {
    base.green = isDark ? '#3B82F6' : '#2563EB';
    base.greenPressed = '#1D4ED8';
    base.greenSoft = isDark ? 'rgba(59,130,246,0.18)' : '#E8F0FF';
    base.amber = '#F59E0B';
    base.rose = '#E87900';
    base.roseSoft = isDark ? 'rgba(232,121,0,0.18)' : '#FFF0E0';
  } else if (colorblind === 'tritan') {
    base.green = isDark ? '#14B8A6' : '#0D9488';
    base.greenPressed = '#0F766E';
    base.greenSoft = isDark ? 'rgba(20,184,166,0.18)' : '#E6F8F6';
    base.amber = '#EC4899';
    base.rose = '#E11D48';
  }
  return base;
}

/** Backwards-compatible default light palette export */
export const colors = {
  ...lightColors,
  coral: lightColors.rose,
  coralSoft: lightColors.roseSoft,
} as const;

export const fonts = {
  regular: 'PlusJakartaSans_400Regular',
  medium: 'PlusJakartaSans_500Medium',
  semiBold: 'PlusJakartaSans_600SemiBold',
  bold: 'PlusJakartaSans_700Bold',
} as const;

export const typeScale = {
  hero: {
    fontFamily: fonts.bold,
    fontSize: 28,
    lineHeight: 35,
    letterSpacing: -0.6,
    color: colors.inkPrimary,
  },
  sectionTitle: {
    fontFamily: fonts.bold,
    fontSize: 22,
    lineHeight: 28,
    letterSpacing: -0.4,
    color: colors.inkPrimary,
  },
  cardTitle: {
    fontFamily: fonts.semiBold,
    fontSize: 15,
    lineHeight: 20,
    letterSpacing: -0.2,
    color: colors.inkPrimary,
  },
  body: {
    fontFamily: fonts.regular,
    fontSize: 14,
    lineHeight: 21,
    color: colors.inkSecondary,
  },
  caption: {
    fontFamily: fonts.medium,
    fontSize: 12,
    lineHeight: 16,
    color: colors.inkMuted,
  },
  micro: {
    fontFamily: fonts.semiBold,
    fontSize: 11,
    lineHeight: 14,
    color: colors.inkMuted,
  },
} as const;

export const spacing = {
  xxs: 4,
  xs: 8,
  sm: 12,
  md: 16,
  lg: 20,
  xl: 24,
  xxl: 32,
  xxxl: 40,
} as const;

export const radii = {
  xs: 10,
  sm: 14,
  md: 22,
  lg: 28,
  sheet: 32,
  pill: 999,
} as const;

/**
 * Pronounced, buttery soft shadows matching Inspo #2's floating cards & glowing pill CTAs.
 */
export const shadows: Record<
  'card' | 'subtle' | 'toggleThumb' | 'greenGlow' | 'roseGlow' | 'sheet',
  ViewStyle
> = {
  card: Platform.select({
    ios: {
      shadowColor: '#1A2232',
      shadowOffset: { width: 0, height: 10 },
      shadowOpacity: 0.065,
      shadowRadius: 22,
    },
    default: {
      shadowColor: '#1A2232',
      elevation: 4,
    },
  }),
  subtle: Platform.select({
    ios: {
      shadowColor: '#1A2232',
      shadowOffset: { width: 0, height: 4 },
      shadowOpacity: 0.045,
      shadowRadius: 10,
    },
    default: {
      shadowColor: '#1A2232',
      elevation: 2,
    },
  }),
  toggleThumb: Platform.select({
    ios: {
      shadowColor: '#1A2232',
      shadowOffset: { width: 0, height: 2 },
      shadowOpacity: 0.08,
      shadowRadius: 6,
    },
    default: {
      shadowColor: '#1A2232',
      elevation: 2,
    },
  }),
  greenGlow: Platform.select({
    ios: {
      shadowColor: '#58C456',
      shadowOffset: { width: 0, height: 12 },
      shadowOpacity: 0.34,
      shadowRadius: 20,
    },
    default: {
      shadowColor: '#58C456',
      elevation: 9,
    },
  }),
  roseGlow: Platform.select({
    ios: {
      shadowColor: '#F43F5E',
      shadowOffset: { width: 0, height: 10 },
      shadowOpacity: 0.28,
      shadowRadius: 18,
    },
    default: {
      shadowColor: '#F43F5E',
      elevation: 8,
    },
  }),
  sheet: Platform.select({
    ios: {
      shadowColor: '#1A2232',
      shadowOffset: { width: 0, height: -8 },
      shadowOpacity: 0.07,
      shadowRadius: 24,
    },
    default: {
      shadowColor: '#1A2232',
      elevation: 14,
    },
  }),
};

export type AccentTone = 'green' | 'amber' | 'violet' | 'coral' | 'blue';

export const accentMap: Record<AccentTone, { solid: string; soft: string }> = {
  green: { solid: lightColors.green, soft: lightColors.greenSoft },
  blue: { solid: lightColors.blue, soft: lightColors.blueSoft },
  amber: { solid: lightColors.amber, soft: lightColors.amberSoft },
  violet: { solid: lightColors.violet, soft: lightColors.violetSoft },
  coral: { solid: lightColors.rose, soft: lightColors.roseSoft },
};
