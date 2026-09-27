import '../../global.css';

import React, { useEffect, useState } from 'react';
import { Platform, View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { NavigationContainer } from '@react-navigation/native';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';

import { ThemeProvider, useSettingsStore } from './config/theme';
import { useAuthStore } from '../shared/store/auth.store';
import { RootNavigator } from './navigation/RootNavigator';
import { navigationRef } from './navigation/navigation-ref';
import { LoadingOverlay } from '../shared/ui';
import { usePushNotifications } from '../features/notifications/hooks/usePushNotifications';
import { notificationApi } from '../features/notifications/api/notification.api';
import * as Device from 'expo-device';
import { useRealtimeSync } from '../shared/hooks/use-realtime-sync';
import { useNotificationNavigation } from '../features/notifications/hooks/use-notification-navigation';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      refetchOnWindowFocus: false,
    },
  },
});

function PushNotificationHandler({ navReady }: { navReady: boolean }) {
  const { expoPushToken } = usePushNotifications();
  useRealtimeSync();
  useNotificationNavigation(navReady);
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);

  useEffect(() => {
    if (isAuthenticated && expoPushToken) {
      notificationApi
        .registerFcmToken({
          fcmToken: expoPushToken,
          deviceName: Device.deviceName || 'Unknown Device',
          platform: Platform.OS.toUpperCase() as 'ANDROID' | 'IOS',
        })
        .catch((err) => {
          console.error('Failed to register FCM token:', err);
        });
    }
  }, [isAuthenticated, expoPushToken]);

  return null;
}

export default function App() {
  const initializeAuth = useAuthStore((s) => s.initialize);
  const hydrateSettings = useSettingsStore((s) => s.hydrate);
  const isSettingsHydrated = useSettingsStore((s) => s.isHydrated);
  const [navReady, setNavReady] = useState(false);

  useEffect(() => {
    // Đọc cài đặt giao diện trước, rồi mới khôi phục phiên đăng nhập - tránh
    // nháy theme mặc định trong lúc màn hình đầu tiên dựng lên.
    void hydrateSettings().then(() => initializeAuth());
  }, [hydrateSettings, initializeAuth]);

  if (!isSettingsHydrated) {
    return <View className="flex-1 bg-ios-bg" />;
  }

  return (
    <SafeAreaProvider>
      <QueryClientProvider client={queryClient}>
        <ThemeProvider>
          <NavigationContainer ref={navigationRef} onReady={() => setNavReady(true)}>
            <RootNavigator />
            <PushNotificationHandler navReady={navReady} />
          </NavigationContainer>
          <LoadingOverlay />
        </ThemeProvider>
      </QueryClientProvider>
    </SafeAreaProvider>
  );
}
