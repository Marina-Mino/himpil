import { Headphones, Volume2, VolumeX } from 'lucide-react-native';
import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { colors, fonts, radii, shadows, spacing } from '../../theme/tokens';

export interface EarbudStatusPillProps {
  connected: boolean;
  routeLabel?: string;
  allowSpeakerOverride: boolean;
  onPress?: () => void;
}

/**
 * Clean floating status pill surfacing Himpil's signature Earbud Safety Gate.
 */
export function EarbudStatusPill({
  connected,
  routeLabel,
  allowSpeakerOverride,
  onPress,
}: EarbudStatusPillProps) {
  const isSafeEarbud = connected;
  const isSpeakerAllowed = !connected && allowSpeakerOverride;

  const dotColor = isSafeEarbud
    ? colors.green
    : isSpeakerAllowed
      ? colors.amber
      : colors.coral;

  const badgeBg = isSafeEarbud
    ? colors.greenSoft
    : isSpeakerAllowed
      ? colors.amberSoft
      : colors.surfaceSubtle;

  const label = isSafeEarbud
    ? routeLabel
      ? `Earbuds · ${routeLabel}`
      : 'Earbuds Safe'
    : isSpeakerAllowed
      ? 'Speaker Allowed'
      : 'Commute Safe · Vibrate';

  return (
    <Pressable
      onPress={onPress}
      disabled={!onPress}
      style={[styles.pill, shadows.subtle, { backgroundColor: colors.canvas }]}
    >
      <View style={[styles.iconWrap, { backgroundColor: badgeBg }]}>
        {isSafeEarbud ? (
          <Headphones size={14} color={colors.green} strokeWidth={2.3} />
        ) : isSpeakerAllowed ? (
          <Volume2 size={14} color={colors.amber} strokeWidth={2.3} />
        ) : (
          <VolumeX size={14} color={colors.coral} strokeWidth={2.3} />
        )}
      </View>

      <Text style={styles.text} numberOfLines={1}>
        {label}
      </Text>

      <View style={[styles.dot, { backgroundColor: dotColor }]} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    paddingVertical: 6,
    paddingLeft: 6,
    paddingRight: 12,
    borderRadius: radii.pill,
    borderWidth: 1,
    borderColor: colors.borderHairline,
    alignSelf: 'flex-start',
  },
  iconWrap: {
    width: 26,
    height: 26,
    borderRadius: 13,
    alignItems: 'center',
    justifyContent: 'center',
  },
  text: {
    fontFamily: fonts.semiBold,
    fontSize: 12,
    color: colors.inkPrimary,
    maxWidth: 165,
  },
  dot: {
    width: 7,
    height: 7,
    borderRadius: 4,
  },
});
