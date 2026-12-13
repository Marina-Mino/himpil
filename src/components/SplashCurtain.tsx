import React, { useEffect } from 'react';
import { Dimensions, StyleSheet, Text, View } from 'react-native';
import Animated, {
  Easing,
  runOnJS,
  useAnimatedProps,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import Svg, { Circle, G, Path, Rect } from 'react-native-svg';
import { useHimpilTheme } from '../theme/ThemeContext';
import { fonts } from '../theme/tokens';

const AnimatedPath = Animated.createAnimatedComponent(Path);
const AnimatedCircle = Animated.createAnimatedComponent(Circle);

const { height: SCREEN_H } = Dimensions.get('window');

export interface SplashCurtainProps {
  onComplete: () => void;
}

/**
 * Animated map-route-to-destination launch screen:
 * 1. Minimalist transit route draws across the map grid
 * 2. Destination pin drops in with a spring bounce + geofence ripple blooms
 * 3. Entire splash curtain smoothly slides down to reveal the Dashboard
 */
export function SplashCurtain({ onComplete }: SplashCurtainProps) {
  const { palette } = useHimpilTheme();

  const routeProgress = useSharedValue(220);
  const pinY = useSharedValue(-28);
  const pinOpacity = useSharedValue(0);
  const rippleScale = useSharedValue(0.3);
  const rippleOpacity = useSharedValue(0);
  const wordOpacity = useSharedValue(0);
  const curtainY = useSharedValue(0);
  const curtainOpacity = useSharedValue(1);

  useEffect(() => {
    routeProgress.value = withDelay(
      100,
      withTiming(0, { duration: 750, easing: Easing.out(Easing.cubic) })
    );
    wordOpacity.value = withDelay(450, withTiming(1, { duration: 400 }));

    pinOpacity.value = withDelay(600, withTiming(1, { duration: 180 }));
    pinY.value = withDelay(600, withSpring(0, { damping: 12, stiffness: 200 }));

    rippleOpacity.value = withDelay(
      760,
      withTiming(0.75, { duration: 150 }, () => {
        rippleOpacity.value = withTiming(0, { duration: 520 });
      })
    );
    rippleScale.value = withDelay(
      760,
      withTiming(1.65, { duration: 650, easing: Easing.out(Easing.quad) })
    );

    curtainY.value = withDelay(
      1420,
      withTiming(
        SCREEN_H,
        { duration: 580, easing: Easing.inOut(Easing.cubic) },
        (finished) => {
          if (finished) runOnJS(onComplete)();
        }
      )
    );
    curtainOpacity.value = withDelay(1650, withTiming(0, { duration: 280 }));
  }, []);

  const routeProps = useAnimatedProps(() => ({
    strokeDashoffset: routeProgress.value,
  }));

  const pinStyle = useAnimatedStyle(() => ({
    opacity: pinOpacity.value,
    transform: [{ translateY: pinY.value }],
  }));

  const rippleStyle = useAnimatedStyle(() => ({
    opacity: rippleOpacity.value,
    transform: [{ scale: rippleScale.value }],
  }));

  const wordStyle = useAnimatedStyle(() => ({
    opacity: wordOpacity.value,
  }));

  const curtainStyle = useAnimatedStyle(() => ({
    opacity: curtainOpacity.value,
    transform: [{ translateY: curtainY.value }],
  }));

  return (
    <Animated.View
      style={[
        styles.overlay,
        { backgroundColor: palette.canvas },
        curtainStyle,
      ]}
    >
      <View style={styles.illustrationWrap}>
        <Svg width={240} height={160} viewBox="0 0 240 160">
          <Rect
            x={16}
            y={12}
            width={208}
            height={136}
            rx={28}
            fill={palette.surfaceSubtle}
          />
          <G
            stroke={palette.surfaceElevated}
            strokeWidth={4}
            strokeLinecap="round"
          >
            <Path d="M16 56 L224 72" />
            <Path d="M16 112 L224 102" />
            <Path d="M78 12 L64 148" />
            <Path d="M164 12 L176 148" />
          </G>
          <Circle
            cx={52}
            cy={116}
            r={6}
            fill={palette.blue}
            stroke={palette.surfaceElevated}
            strokeWidth={2.5}
          />
          <AnimatedPath
            d="M52 116 C 72 90, 96 112, 122 86 C 142 66, 162 96, 186 96"
            fill="none"
            stroke={palette.green}
            strokeWidth={4.5}
            strokeLinecap="round"
            strokeDasharray={220}
            animatedProps={routeProps}
          />
          <Circle
            cx={186}
            cy={96}
            r={14}
            fill={palette.green}
            fillOpacity={0.18}
          />
        </Svg>

        {/* Geofence Ripple Ring */}
        <Animated.View
          pointerEvents="none"
          style={[
            styles.rippleDot,
            {
              borderColor: palette.green,
              backgroundColor: palette.greenSoft,
            },
            rippleStyle,
          ]}
        />

        {/* Dropping Pin */}
        <Animated.View pointerEvents="none" style={[styles.pinWrap, pinStyle]}>
          <Svg width={32} height={38} viewBox="0 0 32 38">
            <Path
              d="M16 36 C 16 36 2 23 2 14 A 14 14 0 1 1 30 14 C 30 23 16 36 16 36 Z"
              fill={palette.green}
            />
            <Circle cx={16} cy={14} r={5} fill="#FFFFFF" />
          </Svg>
        </Animated.View>
      </View>

      <Animated.View style={[styles.titleWrap, wordStyle]}>
        <Text style={[styles.wordmark, { color: palette.inkPrimary }]}>
          Himpil
        </Text>
      </Animated.View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  overlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    zIndex: 100,
    alignItems: 'center',
    justifyContent: 'center',
  },
  illustrationWrap: {
    width: 240,
    height: 160,
    position: 'relative',
  },
  rippleDot: {
    position: 'absolute',
    left: 162,
    top: 72,
    width: 48,
    height: 48,
    borderRadius: 24,
    borderWidth: 2,
  },
  pinWrap: {
    position: 'absolute',
    left: 170,
    top: 58,
  },
  titleWrap: {
    marginTop: 14,
  },
  wordmark: {
    fontFamily: fonts.bold,
    fontSize: 30,
    letterSpacing: -0.7,
  },
});
