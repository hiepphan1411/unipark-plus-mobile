import '../../global.css';

import React, { useEffect } from 'react';
import { View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { NavigationContainer } from '@react-navigation/native';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';

import { ThemeProvider, useSettingsStore } from './config/theme';
import { useAuthStore } from '../shared/store/auth.store';
import { RootNavigator } from './navigation/RootNavigator';
import { LoadingOverlay } from '../shared/ui';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      refetchOnWindowFocus: false,
    },
  },
});

export default function App() {
  const initializeAuth = useAuthStore((s) => s.initialize);
  const hydrateSettings = useSettingsStore((s) => s.hydrate);
  const isSettingsHydrated = useSettingsStore((s) => s.isHydrated);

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
          <NavigationContainer>
            <RootNavigator />
          </NavigationContainer>
          <LoadingOverlay />
        </ThemeProvider>
      </QueryClientProvider>
    </SafeAreaProvider>
  );
}
