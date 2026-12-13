import React, { useEffect, useState } from 'react';
import {
  Pressable,
  StyleSheet,
  Text,
  View,
  type LayoutChangeEvent,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from 'react-native-reanimated';
import { useHimpilTheme } from '../../theme/ThemeContext';
import { fonts, radii, shadows } from '../../theme/tokens';

export interface SegmentedOption<T extends string> {
  value: T;
  label: string;
  icon?: React.ReactNode;
  inactiveTextColor?: string;
}

export interface SlidingSegmentedControlProps<T extends string> {
  options: SegmentedOption<T>[];
  value: T;
  onChange: (next: T) => void;
  activeColor?: string;
  style?: StyleProp<ViewStyle>;
}

/**
 * Animated sliding pill segmented toggle matching Himpil's finalized v4 UI:
 * - Smooth spring-animated thumb
 * - Restrained subtle elevation shadow
 * - Tactile tap feedback
 */
export function SlidingSegmentedControl<T extends string>({
  options,
  value,
  onChange,
  activeColor,
  style,
}: SlidingSegmentedControlProps<T>) {
  const { palette, playTapFeedback } = useHimpilTheme();
  const [trackWidth, setTrackWidth] = useState(0);
  const activeIndex = Math.max(
    0,
    options.findIndex((o) => o.value === value)
  );

  const padding = 3;
  const segmentWidth =
    trackWidth > padding * 2
      ? (trackWidth - padding * 2) / Math.max(1, options.length)
      : 0;

  const translateX = useSharedValue(0);

  useEffect(() => {
    if (segmentWidth > 0) {
      translateX.value = withSpring(activeIndex * segmentWidth, {
        damping: 20,
        stiffness: 260,
        mass: 0.85,
      });
    }
  }, [activeIndex, segmentWidth, translateX]);

  const thumbStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: translateX.value }],
  }));

  const handleLayout = (e: LayoutChangeEvent) => {
    setTrackWidth(e.nativeEvent.layout.width);
  };

  return (
    <View
      onLayout={handleLayout}
      style={[
        styles.track,
        { backgroundColor: palette.surfaceSubtle },
        style,
      ]}
    >
      {segmentWidth > 0 ? (
        <Animated.View
          pointerEvents="none"
          style={[
            styles.thumb,
            shadows.toggleThumb,
            {
              width: segmentWidth,
              backgroundColor: activeColor ?? palette.green,
            },
            thumbStyle,
          ]}
        />
      ) : null}

      {options.map((opt) => {
        const selected = opt.value === value;
        const textColor = selected
          ? '#FFFFFF'
          : opt.inactiveTextColor ?? palette.inkSecondary;

        return (
          <Pressable
            key={opt.value}
            onPress={() => {
              playTapFeedback();
              onChange(opt.value);
            }}
            style={styles.segment}
          >
            {opt.icon ? <View style={styles.iconSlot}>{opt.icon}</View> : null}
            <Text style={[styles.label, { color: textColor }]} numberOfLines={1}>
              {opt.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  track: {
    flexDirection: 'row',
    borderRadius: radii.pill,
    padding: 3,
    position: 'relative',
    alignItems: 'center',
  },
  thumb: {
    position: 'absolute',
    top: 3,
    bottom: 3,
    left: 3,
    borderRadius: radii.pill,
  },
  segment: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 7,
    paddingHorizontal: 8,
    gap: 4,
    zIndex: 2,
  },
  iconSlot: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  label: {
    fontFamily: fonts.bold,
    fontSize: 12,
  },
});
