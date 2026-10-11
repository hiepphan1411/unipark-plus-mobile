import React, { useEffect, useState } from 'react';
import { Image, Pressable, StyleSheet, View, useWindowDimensions } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  runOnJS,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { useTranslation } from '../../core/config/i18n';
import { BlurView } from './blur';
import { CloseIcon } from './icons';
import { Animated, IOS_SPRING, TIMING_FAST } from './motion';
import { Portal, useHardwareBack } from './Portal';
import { Text } from './Text';

// ============================================================
// Xem ảnh toàn màn hình trên nền đen (ảnh đại diện, ảnh minh chứng…): ảnh phóng ra từ
// giữa màn, chạm nền, nút đóng hoặc nút Back của Android để thu lại.
// ============================================================

export function ImageViewer({
  visible,
  uri,
  onClose,
  title,
  /** Ảnh vuông bo tròn (ảnh đại diện) thay vì giữ nguyên tỉ lệ. */
  circular = false,
  footer,
}: {
  visible: boolean;
  uri: string | null;
  onClose: () => void;
  title?: string;
  circular?: boolean;
  footer?: React.ReactNode;
}) {
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();
  const [mounted, setMounted] = useState(visible);
  const progress = useSharedValue(0);

  useEffect(() => {
    if (visible) {
      setMounted(true);
      progress.value = withSpring(1, IOS_SPRING);
      return;
    }
    progress.value = withTiming(0, TIMING_FAST, (finished) => {
      if (finished) {
        runOnJS(setMounted)(false);
      }
    });
  }, [visible, progress]);

  useHardwareBack(visible, onClose);

  const backdropStyle = useAnimatedStyle(() => ({ opacity: progress.value }));
  const imageStyle = useAnimatedStyle(() => ({
    opacity: progress.value,
    transform: [{ scale: 0.86 + progress.value * 0.14 }],
  }));

  if (!mounted || !uri) {
    return null;
  }

  const side = Math.min(width - 32, height * 0.6);

  return (
    <Portal>
      <View style={StyleSheet.absoluteFill} pointerEvents={visible ? 'auto' : 'none'}>
        <StatusBar style="light" />
        <Animated.View style={[StyleSheet.absoluteFill, backdropStyle]}>
          <Pressable className="flex-1 bg-black" onPress={onClose} />
        </Animated.View>

        <View
          pointerEvents="box-none"
          style={{ paddingTop: insets.top + 8 }}
          className="absolute left-0 right-0 top-0 flex-row items-center gap-3 px-4"
        >
          <View className="min-w-0 flex-1">
            {!!title && (
              <Text numberOfLines={1} className="text-[17px] font-semibold tracking-tight text-white">
                {title}
              </Text>
            )}
          </View>
          <Pressable
            onPress={onClose}
            hitSlop={10}
            accessibilityRole="button"
            accessibilityLabel={t('common.close')}
            className="h-10 w-10 overflow-hidden rounded-full active:opacity-60"
          >
            <BlurView intensity={50} tint="dark" className="h-full w-full items-center justify-center">
              <View pointerEvents="none" className="absolute inset-0 bg-white/[0.14]" />
              <CloseIcon size={15} color="#ffffff" strokeWidth={2.6} />
            </BlurView>
          </Pressable>
        </View>

        <View pointerEvents="box-none" className="flex-1 items-center justify-center">
          <Animated.View style={imageStyle}>
            <Image
              source={{ uri }}
              resizeMode={circular ? 'cover' : 'contain'}
              style={
                circular
                  ? { width: side, height: side, borderRadius: side / 2 }
                  : { width: width, height: height * 0.72 }
              }
              accessibilityIgnoresInvertColors
            />
          </Animated.View>
        </View>

        {!!footer && (
          <View
            pointerEvents="box-none"
            style={{ paddingBottom: insets.bottom + 16 }}
            className="absolute bottom-0 left-0 right-0 px-5"
          >
            {footer}
          </View>
        )}
      </View>
    </Portal>
  );
}
