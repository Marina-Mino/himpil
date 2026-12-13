import {
  PlusJakartaSans_400Regular,
  PlusJakartaSans_500Medium,
  PlusJakartaSans_600SemiBold,
  PlusJakartaSans_700Bold,
  useFonts,
} from '@expo-google-fonts/plus-jakarta-sans';
import { StatusBar } from 'expo-status-bar';
import React, { Component, useCallback, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { SplashCurtain } from './src/components/SplashCurtain';
import { BottomNavBar } from './src/components/ui/BottomNavBar';
import { AlarmsScreen } from './src/screens/AlarmsScreen';
import { DashboardScreen } from './src/screens/DashboardScreen';
import { MapAlarmScreen } from './src/screens/MapAlarmScreen';
import { MyStopsScreen } from './src/screens/MyStopsScreen';
import { OnTripScreen } from './src/screens/OnTripScreen';
import { SettingsScreen } from './src/screens/SettingsScreen';
import { HimpilStoreProvider, useHimpilStore } from './src/state/HimpilStore';
import { ThemeProvider, useHimpilTheme } from './src/theme/ThemeContext';

class AppErrorBoundary extends Component<
  { children: React.ReactNode },
  { hasError: boolean }
> {
  state = { hasError: false };

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  render() {
    if (this.state.hasError) {
      return (
        <View style={styles.errorWrap}>
          <Text style={styles.errorTitle}>Something went wrong</Text>
          <Pressable
            onPress={() => this.setState({ hasError: false })}
            style={styles.errorBtn}
          >
            <Text style={styles.errorBtnText}>Reload Himpil</Text>
          </Pressable>
        </View>
      );
    }
    return this.props.children;
  }
}

/**
 * High-performance screen shell:
 * - Keeps Home, My Stops, Alarms, and Settings persistently mounted so switching tabs is instant (<16ms)
 *   and never replays toggle animations or tears down the Home map on tab switches.
 * - Unmounts Dashboard's MapLibre TextureView ONLY when MapAlarmScreen or OnTripScreen takes over,
 *   guaranteeing at most ONE native MapLibre GL context exists at any moment (zero EGL crashes).
 */
function HimpilShell() {
  const { view, activeTab, navigateTab } = useHimpilStore();
  const { palette, isDark } = useHimpilTheme();
  const [showSplash, setShowSplash] = useState(true);

  const isFullMapScreen = view === 'setup' || view === 'trip';
  const handleSplashDone = useCallback(() => setShowSplash(false), []);

  return (
    <View style={[styles.shell, { backgroundColor: palette.canvas }]}>
      <StatusBar style={isDark ? 'light' : 'dark'} />

      <View style={styles.stage}>
        {/* Persistent Main Tabs (instant switching, zero remount lag) */}
        <View
          style={[
            styles.layer,
            view === 'home' ? styles.layerVisible : styles.layerHidden,
          ]}
          pointerEvents={view === 'home' ? 'auto' : 'none'}
        >
          <DashboardScreen showMap={!isFullMapScreen} />
        </View>

        <View
          style={[
            styles.layer,
            view === 'stops' ? styles.layerVisible : styles.layerHidden,
          ]}
          pointerEvents={view === 'stops' ? 'auto' : 'none'}
        >
          <MyStopsScreen />
        </View>

        <View
          style={[
            styles.layer,
            view === 'alarms' ? styles.layerVisible : styles.layerHidden,
          ]}
          pointerEvents={view === 'alarms' ? 'auto' : 'none'}
        >
          <AlarmsScreen />
        </View>

        <View
          style={[
            styles.layer,
            view === 'settings' ? styles.layerVisible : styles.layerHidden,
          ]}
          pointerEvents={view === 'settings' ? 'auto' : 'none'}
        >
          <SettingsScreen />
        </View>

        {/* Full-Map Screens mounted cleanly on demand */}
        {view === 'setup' ? (
          <View style={[styles.layer, styles.layerTop]}>
            <MapAlarmScreen />
          </View>
        ) : null}

        {view === 'trip' ? (
          <View style={[styles.layer, styles.layerTop]}>
            <OnTripScreen />
          </View>
        ) : null}
      </View>

      {!isFullMapScreen ? (
        <BottomNavBar activeTab={activeTab} onSelectTab={navigateTab} />
      ) : null}

      {showSplash ? <SplashCurtain onComplete={handleSplashDone} /> : null}
    </View>
  );
}

function ThemedRoot() {
  const { settings } = useHimpilStore();
  return (
    <ThemeProvider settings={settings}>
      <HimpilShell />
    </ThemeProvider>
  );
}

export default function App() {
  const [fontsLoaded] = useFonts({
    PlusJakartaSans_400Regular,
    PlusJakartaSans_500Medium,
    PlusJakartaSans_600SemiBold,
    PlusJakartaSans_700Bold,
  });

  if (!fontsLoaded) {
    return <View style={styles.bootBlank} />;
  }

  return (
    <AppErrorBoundary>
      <GestureHandlerRootView style={styles.flex}>
        <SafeAreaProvider>
          <HimpilStoreProvider>
            <ThemedRoot />
          </HimpilStoreProvider>
        </SafeAreaProvider>
      </GestureHandlerRootView>
    </AppErrorBoundary>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  bootBlank: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
  shell: {
    flex: 1,
  },
  stage: {
    flex: 1,
    position: 'relative',
  },
  layer: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
  },
  layerVisible: {
    opacity: 1,
    zIndex: 2,
  },
  layerHidden: {
    opacity: 0,
    zIndex: 0,
  },
  layerTop: {
    opacity: 1,
    zIndex: 10,
  },
  errorWrap: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FFFFFF',
    gap: 14,
    padding: 24,
  },
  errorTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#1A2232',
  },
  errorBtn: {
    backgroundColor: '#58C456',
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 999,
  },
  errorBtnText: {
    color: '#FFFFFF',
    fontWeight: '700',
    fontSize: 14,
  },
});
