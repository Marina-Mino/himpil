import { Bell, Home, MapPin, Settings } from 'lucide-react-native';
import React, { useEffect, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useHimpilTheme } from '../../theme/ThemeContext';
import type { MainTab } from '../../types/himpil';

const TABS: MainTab[] = ['home', 'stops', 'alarms', 'settings'];

export interface BottomNavBarProps {
  activeTab: MainTab;
  onSelectTab: (tab: MainTab) => void;
}

/**
 * Icons-only 4-tab bottom menu bar with smooth spring-sliding active pill.
 */
export function BottomNavBar({ activeTab, onSelectTab }: BottomNavBarProps) {
  const { palette, playTapFeedback } = useHimpilTheme();
  const insets = useSafeAreaInsets();
  const [barWidth, setBarWidth] = useState(0);

  const activeIdx = Math.max(0, TABS.indexOf(activeTab));
  const horizontalPad = 16;
  const slotWidth =
    barWidth > horizontalPad * 2 ? (barWidth - horizontalPad * 2) / 4 : 0;

  const translateX = useSharedValue(0);

  useEffect(() => {
    if (slotWidth > 0) {
      translateX.value = withSpring(activeIdx * slotWidth, {
        damping: 20,
        stiffness: 250,
        mass: 0.9,
      });
    }
  }, [activeIdx, slotWidth, translateX]);

  const indicatorStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: translateX.value }],
  }));

  const renderIcon = (tab: MainTab, color: string) => {
    const props = { size: 22, color, strokeWidth: 2.2 };
    switch (tab) {
      case 'home':
        return <Home {...props} />;
      case 'stops':
        return <MapPin {...props} />;
      case 'alarms':
        return <Bell {...props} />;
      case 'settings':
        return <Settings {...props} />;
    }
  };

  return (
    <View
      onLayout={(e) => setBarWidth(e.nativeEvent.layout.width)}
      style={[
        styles.bar,
        {
          backgroundColor: palette.surfaceElevated,
          borderTopColor: palette.borderHairline,
          paddingBottom: Math.max(14, insets.bottom + 8),
        },
      ]}
    >
      {slotWidth > 0 ? (
        <Animated.View
          pointerEvents="none"
          style={[styles.indicatorSlot, { width: slotWidth }, indicatorStyle]}
        >
          <View
            style={[
              styles.indicatorPill,
              { backgroundColor: palette.greenSoft },
            ]}
          />
        </Animated.View>
      ) : null}

      {TABS.map((tab) => {
        const active = tab === activeTab;
        return (
          <Pressable
            key={tab}
            onPress={() => {
              playTapFeedback();
              onSelectTab(tab);
            }}
            accessibilityLabel={tab}
            style={styles.tabBtn}
          >
            {renderIcon(tab, active ? palette.green : palette.inkMuted)}
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    flexDirection: 'row',
    paddingHorizontal: 16,
    paddingTop: 8,
    borderTopWidth: 1,
    position: 'relative',
  },
  indicatorSlot: {
    position: 'absolute',
    top: 8,
    left: 16,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  indicatorPill: {
    width: 52,
    height: 40,
    borderRadius: 15,
  },
  tabBtn: {
    flex: 1,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 2,
  },
});
