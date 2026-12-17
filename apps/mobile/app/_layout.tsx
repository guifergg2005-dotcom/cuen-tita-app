import React from 'react';
import { ActivityIndicator, View } from 'react-native';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { MobileStoreProvider, useMobileStore } from '@/context/mobile-store';
import { WendyLetterModal } from '@/components/wendy-letter-modal';
import { WelcomeOnboardingModal } from '@/components/welcome-onboarding-modal';
import { FgToastBanner } from '@/components/fg-toast-banner';
import { AppLockGate } from '@/components/app-lock-gate';

function RootNavigator() {
  const { theme, isHydrated } = useMobileStore();

  if (!isHydrated) {
    return (
      <View
        style={{
          flex: 1,
          backgroundColor: '#080b12',
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <StatusBar style="light" />
        <ActivityIndicator size="large" color="#d0a55c" />
      </View>
    );
  }

  return (
    <View style={{ flex: 1, backgroundColor: theme.colors.bg }}>
      <StatusBar style="light" />
      <Stack
        screenOptions={{
          headerStyle: { backgroundColor: theme.colors.bgSecondary },
          headerTintColor: theme.colors.textPrimary,
          headerTitleStyle: { fontWeight: '800', color: theme.colors.textPrimary },
          headerShadowVisible: false,
          contentStyle: { backgroundColor: theme.colors.bg },
        }}
      >
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen
          name="add-transaction"
          options={{
            presentation: 'modal',
            title: 'Registrar movimiento',
            headerShown: false,
          }}
        />
        <Stack.Screen
          name="universe-modal"
          options={{
            presentation: 'modal',
            title: 'Universo Cuen-tita',
          }}
        />
        <Stack.Screen
          name="world/[id]"
          options={{
            title: 'Mundo Financiero',
            headerBackTitle: 'Atrás',
          }}
        />
      </Stack>

      <WendyLetterModal />
      <WelcomeOnboardingModal />
      <FgToastBanner />
      <AppLockGate />
    </View>
  );
}

export default function RootLayout() {
  return (
    <SafeAreaProvider>
      <MobileStoreProvider>
        <RootNavigator />
      </MobileStoreProvider>
    </SafeAreaProvider>
  );
}
