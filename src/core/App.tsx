import '../../global.css';

import React, { useEffect, useMemo, useState } from 'react';
import { Platform, View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { DarkTheme, DefaultTheme, NavigationContainer } from '@react-navigation/native';
import type { Theme } from '@react-navigation/native';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';

import { ThemeProvider, useSettingsStore, useTheme } from './config/theme';
import { useAuthStore } from '../shared/store/auth.store';
import { useAvatarStore } from '../shared/store/avatar.store';
import { useNfcStore } from '../shared/store/nfc.store';
import { RootNavigator } from './navigation/RootNavigator';
import { navigationRef } from './navigation/navigation-ref';
import { DialogHost, LoadingOverlay, PortalHost } from '../shared/ui';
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

/** WebSocket thông báo chạy được ở mọi nền tảng, kể cả bản web. */
function RealtimeSync() {
  useRealtimeSync();
  return null;
}

/**
 * Thông báo đẩy (FCM) chỉ có trên máy thật: expo-notifications không có
 * getLastNotificationResponse trên web, gọi tới là bản web trắng màn ngay khi mở.
 */
function PushNotificationHandler({ navReady }: { navReady: boolean }) {
  const { expoPushToken } = usePushNotifications();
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

/**
 * NavigationContainer nằm trong ThemeProvider để lấy màu nền theo chế độ: native-stack tô nền
 * màn bằng theme này trong lúc chuyển cảnh, để mặc định thì chế độ tối sẽ nháy nền trắng.
 */
function AppNavigation() {
  const { palette, ios, isDark } = useTheme();
  const [navReady, setNavReady] = useState(false);

  const navigationTheme = useMemo<Theme>(() => {
    const base = isDark ? DarkTheme : DefaultTheme;
    return {
      ...base,
      dark: isDark,
      colors: {
        ...base.colors,
        primary: palette.primary,
        background: ios.bg,
        card: ios.card,
        text: ios.label,
        border: ios.separator,
        notification: ios.red,
      },
    };
  }, [isDark, palette.primary, ios]);

  return (
    <NavigationContainer
      ref={navigationRef}
      theme={navigationTheme}
      onReady={() => setNavReady(true)}
    >
      <RootNavigator />
      <RealtimeSync />
      {Platform.OS !== 'web' && <PushNotificationHandler navReady={navReady} />}
    </NavigationContainer>
  );
}

export default function App() {
  const initializeAuth = useAuthStore((s) => s.initialize);
  const hydrateSettings = useSettingsStore((s) => s.hydrate);
  const hydrateAvatars = useAvatarStore((s) => s.hydrate);
  const isSettingsHydrated = useSettingsStore((s) => s.isHydrated);

  const refreshNfc = useNfcStore((s) => s.refresh);

  useEffect(() => {
    // Đọc cài đặt giao diện trước, rồi mới khôi phục phiên đăng nhập - tránh
    // nháy theme mặc định trong lúc màn hình đầu tiên dựng lên.
    void hydrateSettings().then(() => initializeAuth());
    void hydrateAvatars();
    // Biết sớm máy có NFC không để thanh tab/trang chủ ẩn hay hiện lối vào chạm NFC
    void refreshNfc();
  }, [hydrateSettings, initializeAuth, hydrateAvatars, refreshNfc]);

  if (!isSettingsHydrated) {
    return <View className="flex-1 bg-ios-bg" />;
  }

  return (
    <SafeAreaProvider>
      <QueryClientProvider client={queryClient}>
        <ThemeProvider>
          <AppNavigation />
          {/* Bảng trượt (Sheet) vẽ ở đây để nằm trên điều hướng và nhận được sự kiện bàn phím */}
          <PortalHost />
          {/* Hộp thoại của app (thay Alert hệ thống) - nằm trên cả bảng trượt */}
          <DialogHost />
          <LoadingOverlay />
        </ThemeProvider>
      </QueryClientProvider>
    </SafeAreaProvider>
  );
}
