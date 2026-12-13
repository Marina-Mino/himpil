import React from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { colors, radii, shadows, spacing } from '../../theme/tokens';

export interface SurfaceCardProps {
  children: React.ReactNode;
  variant?: 'elevated' | 'inset';
  style?: StyleProp<ViewStyle>;
}

/**
 * Pure white elevated card (soft diffuse shadow, zero harsh border)
 * or ultra-soft #F7F9FC inset card matching Inspo #2's "Wireframe progress" card.
 */
export function SurfaceCard({
  children,
  variant = 'elevated',
  style,
}: SurfaceCardProps) {
  return (
    <View
      style={[
        styles.base,
        variant === 'elevated' ? [styles.elevated, shadows.card] : styles.inset,
        style,
      ]}
    >
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  base: {
    borderRadius: radii.md,
    padding: spacing.lg,
  },
  elevated: {
    backgroundColor: colors.surfaceElevated,
  },
  inset: {
    backgroundColor: colors.surfaceSubtle,
  },
});
