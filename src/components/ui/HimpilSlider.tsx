import React, { useMemo, useRef, useState } from 'react';
import { PanResponder, StyleSheet, View } from 'react-native';
import { useHimpilTheme } from '../../theme/ThemeContext';
import { shadows } from '../../theme/tokens';

export interface HimpilSliderProps {
  value: number;
  min: number;
  max: number;
  step?: number;
  accentColor?: string;
  onChange: (next: number) => void;
}

/**
 * Pure JS/RN tactile slider matching Himpil's clean minimal styling without extra native modules.
 */
export function HimpilSlider({
  value,
  min,
  max,
  step = 1,
  accentColor,
  onChange,
}: HimpilSliderProps) {
  const { palette } = useHimpilTheme();
  const [width, setWidth] = useState(0);
  const widthRef = useRef(0);
  const onChangeRef = useRef(onChange);
  onChangeRef.current = onChange;

  const snapValue = (x: number) => {
    const w = widthRef.current;
    if (w <= 0) return;
    const ratio = Math.max(0, Math.min(1, x / w));
    const raw = min + ratio * (max - min);
    const stepped = Math.round(raw / step) * step;
    const clamped = Math.max(min, Math.min(max, stepped));
    onChangeRef.current(clamped);
  };

  const panResponder = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => true,
        onMoveShouldSetPanResponder: () => true,
        onPanResponderGrant: (evt) => {
          snapValue(evt.nativeEvent.locationX);
        },
        onPanResponderMove: (evt) => {
          snapValue(evt.nativeEvent.locationX);
        },
      }),
    [min, max, step]
  );

  const fraction = Math.max(0, Math.min(1, (value - min) / Math.max(1, max - min)));
  const color = accentColor ?? palette.green;
  const thumbSize = 20;
  const thumbLeft = Math.max(
    0,
    Math.min(Math.max(0, width - thumbSize), fraction * width - thumbSize / 2)
  );

  return (
    <View
      style={styles.hitArea}
      onLayout={(e) => {
        const w = e.nativeEvent.layout.width;
        widthRef.current = w;
        setWidth(w);
      }}
      {...panResponder.panHandlers}
    >
      <View
        pointerEvents="none"
        style={[styles.track, { backgroundColor: palette.surfaceMuted }]}
      >
        <View
          style={[
            styles.fill,
            { backgroundColor: color, width: `${Math.round(fraction * 100)}%` },
          ]}
        />
      </View>
      {width > 0 ? (
        <View
          pointerEvents="none"
          style={[
            styles.thumb,
            shadows.toggleThumb,
            {
              left: thumbLeft,
              borderColor: color,
              backgroundColor: '#FFFFFF',
            },
          ]}
        />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  hitArea: {
    height: 30,
    justifyContent: 'center',
    position: 'relative',
  },
  track: {
    height: 5,
    borderRadius: 3,
    overflow: 'hidden',
  },
  fill: {
    height: '100%',
    borderRadius: 3,
  },
  thumb: {
    position: 'absolute',
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 3,
  },
});
