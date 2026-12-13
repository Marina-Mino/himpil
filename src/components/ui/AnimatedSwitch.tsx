import React, { useEffect } from 'react';
import { Pressable, StyleSheet } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from 'react-native-reanimated';
import { useHimpilTheme } from '../../theme/ThemeContext';
import { shadows } from '../../theme/tokens';

export interface AnimatedSwitchProps {
  value: boolean;
  onValueChange: (next: boolean) => void;
  activeColor?: string;
}

export function AnimatedSwitch({
  value,
  onValueChange,
  activeColor,
}: AnimatedSwitchProps) {
  const { palette, playTapFeedback } = useHimpilTheme();
  const offset = useSharedValue(value ? 20 : 0);

  useEffect(() => {
    offset.value = withSpring(value ? 20 : 0, {
      damping: 18,
      stiffness: 260,
    });
  }, [value, offset]);

  const knobStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: offset.value }],
  }));

  return (
    <Pressable
      onPress={() => {
        playTapFeedback();
        onValueChange(!value);
      }}
      style={[
        styles.track,
        {
          backgroundColor: value
            ? activeColor ?? palette.green
            : palette.surfaceMuted,
        },
      ]}
    >
      <Animated.View style={[styles.knob, shadows.subtle, knobStyle]} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  track: {
    width: 46,
    height: 26,
    borderRadius: 13,
    padding: 3,
    justifyContent: 'center',
  },
  knob: {
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: '#FFFFFF',
  },
});
