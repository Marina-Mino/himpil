import React, { useEffect, useRef, useState } from 'react';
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
 * Animated sliding pill segmented toggle:
 * - Snaps immediately to the current value on first mount/layout (never replays animation from index 0)
 * - Smoothly spring-slides only when the user actually changes the selection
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
  const initializedRef = useRef(false);
  const lastIndexRef = useRef(activeIndex);

  useEffect(() => {
    if (segmentWidth <= 0) return;

    const target = activeIndex * segmentWidth;
    if (!initializedRef.current) {
      // Snap synchronously on first layout — no phantom slide from index 0
      translateX.value = target;
      initializedRef.current = true;
      lastIndexRef.current = activeIndex;
      return;
    }

    if (lastIndexRef.current !== activeIndex) {
      lastIndexRef.current = activeIndex;
      translateX.value = withSpring(target, {
        damping: 20,
        stiffness: 280,
        mass: 0.85,
      });
    } else {
      translateX.value = target;
    }
  }, [activeIndex, segmentWidth, translateX]);

  const thumbStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: translateX.value }],
  }));

  const handleLayout = (e: LayoutChangeEvent) => {
    const w = e.nativeEvent.layout.width;
    if (w !== trackWidth) {
      setTrackWidth(w);
    }
  };

  return (
    <View
      onLayout={handleLayout}
      style={[styles.track, { backgroundColor: palette.surfaceSubtle }, style]}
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
