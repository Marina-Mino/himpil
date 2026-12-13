import React from 'react';
import {
  Pressable,
  StyleSheet,
  Text,
  View,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from 'react-native-reanimated';
import { colors, fonts, radii, shadows, spacing } from '../../theme/tokens';

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

export interface GlowPillButtonProps {
  label?: string;
  icon: React.ReactNode;
  onPress: () => void;
  variant?: 'pillWithBadge' | 'iconOnly' | 'subtleOutline';
  tone?: 'green' | 'coral';
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
}

/**
 * Signature floating CTA from Inspo #2:
 * - pillWithBadge: Vibrant leaf-green pill with bold white text + crisp white inner circle badge
 * - iconOnly: Compact green pill with centered white arrow/icon and diffused green glow
 * - subtleOutline: Clean white bordered pill for secondary actions
 */
export function GlowPillButton({
  label,
  icon,
  onPress,
  variant = 'pillWithBadge',
  tone = 'green',
  disabled = false,
  style,
}: GlowPillButtonProps) {
  const scale = useSharedValue(1);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  const bgColor =
    variant === 'subtleOutline'
      ? colors.canvas
      : tone === 'coral'
        ? colors.coral
        : colors.green;

  const isGlowing = variant !== 'subtleOutline' && !disabled;

  return (
    <AnimatedPressable
      onPress={onPress}
      disabled={disabled}
      onPressIn={() => {
        scale.value = withSpring(0.96, { damping: 18, stiffness: 320 });
      }}
      onPressOut={() => {
        scale.value = withSpring(1, { damping: 16, stiffness: 280 });
      }}
      style={[
        styles.base,
        variant === 'iconOnly' && styles.iconOnly,
        variant === 'pillWithBadge' && styles.pillWithBadge,
        variant === 'subtleOutline' && styles.subtleOutline,
        { backgroundColor: bgColor },
        isGlowing && (tone === 'green' ? shadows.greenGlow : shadows.card),
        disabled && styles.disabled,
        animatedStyle,
        style,
      ]}
    >
      {variant === 'pillWithBadge' && label ? (
        <>
          <Text style={styles.label}>{label}</Text>
          <View style={styles.innerCircle}>{icon}</View>
        </>
      ) : variant === 'subtleOutline' ? (
        <View style={styles.outlineRow}>
          {icon}
          {label ? <Text style={styles.outlineLabel}>{label}</Text> : null}
        </View>
      ) : (
        <View style={styles.centerIcon}>{icon}</View>
      )}
    </AnimatedPressable>
  );
}

const styles = StyleSheet.create({
  base: {
    borderRadius: radii.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pillWithBadge: {
    height: 56,
    paddingLeft: spacing.xl,
    paddingRight: 8,
    flexDirection: 'row',
    gap: spacing.md,
  },
  iconOnly: {
    height: 52,
    minWidth: 88,
    paddingHorizontal: spacing.xl,
  },
  subtleOutline: {
    height: 46,
    paddingHorizontal: spacing.lg,
    borderWidth: 1,
    borderColor: colors.borderHairline,
  },
  disabled: {
    opacity: 0.45,
  },
  label: {
    fontFamily: fonts.semiBold,
    fontSize: 15,
    letterSpacing: -0.1,
    color: colors.inkOnAccent,
  },
  innerCircle: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.canvas,
    alignItems: 'center',
    justifyContent: 'center',
  },
  centerIcon: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  outlineRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  outlineLabel: {
    fontFamily: fonts.semiBold,
    fontSize: 13,
    color: colors.inkPrimary,
  },
});
