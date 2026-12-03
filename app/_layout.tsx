import { useEffect } from 'react';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { useAuthStore } from '../src/store/useAuthStore';
import { useFonts } from 'expo-font';

export default function RootLayout() {
  const hydrate = useAuthStore(s => s.hydrate);
  const [fontsLoaded, fontError] = useFonts({ InstrumentSans: require('../assets/fonts/InstrumentSans.ttf') });

  useEffect(() => { hydrate(); }, [hydrate]);
  if (!fontsLoaded && !fontError) return null;

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <StatusBar style="dark" />
        <Stack screenOptions={{ headerShown: false }}>
          <Stack.Screen name="index" />
          <Stack.Screen name="(auth)" />
          <Stack.Screen name="(agent)" />
        </Stack>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}
