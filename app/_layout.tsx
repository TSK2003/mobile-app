import React from 'react';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { ThemeProvider, useTheme } from '@/theme';
import { ConnectionBanner, InAppNotificationBanner } from '@/components';
import { useAuthBootstrap } from '@/features/auth/useAuthBootstrap';
import { useNotificationBootstrap } from '@/features/notifications/useNotificationBootstrap';
import { registerBackgroundMessageHandler } from '@/services/notificationService';

// Must be registered at module top-level for Android background/terminated messages.
registerBackgroundMessageHandler();

function AppShell() {
  const { colors, isDark } = useTheme();
  useAuthBootstrap();
  useNotificationBootstrap();

  return (
    <>
      <StatusBar style={isDark ? 'light' : 'dark'} backgroundColor={colors.headerBackground} />
      <ConnectionBanner />
      <Stack
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: colors.background },
          animation: 'slide_from_right',
        }}
      >
        <Stack.Screen name="index" />
        <Stack.Screen name="(auth)" />
        <Stack.Screen name="(tabs)" />
        <Stack.Screen
          name="chat/[chatId]"
          options={{
            headerShown: false,
          }}
        />
      </Stack>
      <InAppNotificationBanner />
    </>
  );
}

export default function RootLayout() {
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <ThemeProvider>
          <AppShell />
        </ThemeProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}
