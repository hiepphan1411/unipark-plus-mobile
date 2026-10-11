import React from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import { useTheme } from '../../core/config/theme';
import { useLoadingStore } from '../store/loading.store';
import { BlurView } from './blur';
import { Text } from './Text';

// ============================================================
// Khối chờ toàn màn (HUD) kiểu iOS: ô kính mờ giữa màn hình, spinner xám hệ thống.
// ============================================================

export function LoadingOverlay() {
  const { isLoading, message } = useLoadingStore();
  const { ios, isDark } = useTheme();

  if (!isLoading) {
    return null;
  }

  return (
    <View
      style={StyleSheet.absoluteFill}
      className="z-[9999] items-center justify-center bg-black/20 px-6"
      pointerEvents="auto"
    >
      <View className="min-w-[150px] max-w-[280px] overflow-hidden rounded-[22px]">
        <BlurView
          intensity={80}
          tint={isDark ? 'dark' : 'light'}
          className="items-center justify-center px-6 py-5"
        >
          <View pointerEvents="none" className="absolute inset-0 bg-ios-elevated/80" />
          <ActivityIndicator size="large" color={ios.secondary} />
          {!!message && (
            <Text className="mt-3 text-center text-[14px] font-medium leading-[20px] text-ios-label">
              {message}
            </Text>
          )}
        </BlurView>
      </View>
    </View>
  );
}
