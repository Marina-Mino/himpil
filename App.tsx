import {
  PlusJakartaSans_400Regular,
  PlusJakartaSans_500Medium,
  PlusJakartaSans_600SemiBold,
  PlusJakartaSans_700Bold,
  useFonts,
} from '@expo-google-fonts/plus-jakarta-sans';
import { StatusBar } from 'expo-status-bar';
import React, { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import Animated, { FadeIn } from 'react-native-reanimated';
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

function HimpilShell() {
  const { view, activeTab, navigateTab } = useHimpilStore();
  const { palette, isDark } = useHimpilTheme();
  const [showSplash, setShowSplash] = useState(true);

  const isFullMapScreen = view === 'setup' || view === 'trip';

  const renderScreen = () => {
    switch (view) {
      case 'home':
        return <DashboardScreen />;
      case 'setup':
        return <MapAlarmScreen />;
      case 'trip':
        return <OnTripScreen />;
      case 'stops':
        return <MyStopsScreen />;
      case 'alarms':
        return <AlarmsScreen />;
      case 'settings':
        return <SettingsScreen />;
    }
  };

  return (
    <View style={[styles.shell, { backgroundColor: palette.canvas }]}>
      <StatusBar style={isDark ? 'light' : 'dark'} />

      <Animated.View
        key={view}
        entering={FadeIn.duration(180)}
        style={styles.stage}
      >
        {renderScreen()}
      </Animated.View>

      {!isFullMapScreen ? (
        <BottomNavBar activeTab={activeTab} onSelectTab={navigateTab} />
      ) : null}

      {showSplash ? (
        <SplashCurtain onComplete={() => setShowSplash(false)} />
      ) : null}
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
    <GestureHandlerRootView style={styles.flex}>
      <SafeAreaProvider>
        <HimpilStoreProvider>
          <ThemedRoot />
        </HimpilStoreProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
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
  },
});
