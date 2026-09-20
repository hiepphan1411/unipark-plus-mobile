import React from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import { useLoadingStore } from '../store/loading.store';
import { useTheme } from '../../core/config/theme';

export function LoadingOverlay() {
  const { isLoading, message } = useLoadingStore();
  const { palette, isGlass } = useTheme();

  if (!isLoading) {
    return null;
  }

  const spinnerColor = isGlass ? '#ffffff' : palette.primary;

  return (
    <View
      style={StyleSheet.absoluteFill}
      className={[
        'z-[9999] items-center justify-center px-6',
        isGlass ? 'bg-black/55' : 'bg-black/35',
      ].join(' ')}
      pointerEvents="auto"
    >
      <View
        className={[
          'min-w-[150px] max-w-[280px] items-center justify-center rounded-[24px] px-6 py-5',
          isGlass
            ? 'border-[0.5px] border-white/30 bg-[#1c1c1e]/90 shadow-2xl'
            : 'border border-black/[0.06] bg-white/95 shadow-2xl',
        ].join(' ')}
      >
        <ActivityIndicator size="large" color={spinnerColor} />
        {!!message && (
          <Text
            className={[
              'mt-3 text-center text-[14px] font-medium leading-[20px]',
              isGlass ? 'text-white/90' : 'text-ios-label',
            ].join(' ')}
          >
            {message}
          </Text>
        )}
      </View>
    </View>
  );
}
