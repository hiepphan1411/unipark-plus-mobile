import React, { useEffect, useState } from 'react';
import { Modal, Pressable, ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { runOnJS, useAnimatedStyle, useSharedValue, withSpring, withTiming } from 'react-native-reanimated';
import { IOS_COLORS, useTheme } from '../../core/config/theme';
import { BlurView } from './blur';
import { CloseIcon } from './icons';
import { Animated, IOS_SPRING, TIMING_FAST } from './motion';

// ============================================================
// Bảng trượt từ dưới lên (bottom sheet) kiểu iOS – dùng cho form khai báo xe,
// cấu hình máy chủ, chọn phương thức thanh toán…
//
// Tự chạy bằng lò xo thay vì animationType của Modal để nhịp trượt khớp với
// phần còn lại của app, và lớp nền mờ dần cùng lúc.
// ============================================================

export function Sheet({
  visible,
  onClose,
  title,
  description,
  children,
  footer,
}: {
  visible: boolean;
  onClose: () => void;
  title: string;
  description?: string;
  children: React.ReactNode;
  footer?: React.ReactNode;
}) {
  const insets = useSafeAreaInsets();
  const { isGlass } = useTheme();

  // Giữ Modal sống thêm một nhịp để còn kịp chạy hoạt ảnh đóng.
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

  const backdropStyle = useAnimatedStyle(() => ({ opacity: progress.value }));

  const panelStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: (1 - progress.value) * 640 }],
  }));

  if (!mounted) {
    return null;
  }

  return (
    <Modal visible transparent animationType="none" onRequestClose={onClose} statusBarTranslucent>
      <View className="flex-1 justify-end">
        <Animated.View
          style={[{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 }, backdropStyle]}
        >
          <Pressable className="flex-1 bg-black/45" onPress={onClose} />
        </Animated.View>

        <Animated.View
          style={[
            {
              maxHeight: '88%',
              overflow: 'hidden',
              borderTopLeftRadius: 26,
              borderTopRightRadius: 26,
            },
            panelStyle,
          ]}
        >
          {isGlass ? (
            <BlurView intensity={70} tint="dark" className="w-full">
              <View
                style={{ paddingBottom: insets.bottom + 16 }}
                className="border-t-[0.5px] border-white/20 bg-glass-base/80 px-4 pt-3"
              >
                <SheetBody
                  title={title}
                  description={description}
                  onClose={onClose}
                  footer={footer}
                >
                  {children}
                </SheetBody>
              </View>
            </BlurView>
          ) : (
            <View
              style={{ paddingBottom: insets.bottom + 16 }}
              className="bg-ios-bg px-4 pt-3"
            >
              <SheetBody
                title={title}
                description={description}
                onClose={onClose}
                footer={footer}
              >
                {children}
              </SheetBody>
            </View>
          )}
        </Animated.View>
      </View>
    </Modal>
  );
}

function SheetBody({
  title,
  description,
  onClose,
  children,
  footer,
}: {
  title: string;
  description?: string;
  onClose: () => void;
  children: React.ReactNode;
  footer?: React.ReactNode;
}) {
  const { isGlass } = useTheme();

  return (
    <>
      {/* tay nắm kéo */}
      <View
        className={[
          'mb-3 h-[5px] w-9 self-center rounded-full',
          isGlass ? 'bg-white/30' : 'bg-ios-quaternary',
        ].join(' ')}
      />

      <View className="mb-3 flex-row items-start gap-3">
        <View className="min-w-0 flex-1">
          <Text
            className={[
              'text-[22px] font-bold tracking-tight',
              isGlass ? 'text-white' : 'text-ios-label',
            ].join(' ')}
          >
            {title}
          </Text>
          {!!description && (
            <Text
              className={[
                'mt-[6px] text-[14px] leading-[19px]',
                isGlass ? 'text-white/60' : 'text-ios-secondary',
              ].join(' ')}
            >
              {description}
            </Text>
          )}
        </View>
        <Pressable
          onPress={onClose}
          hitSlop={10}
          className={[
            'h-8 w-8 items-center justify-center rounded-full active:opacity-60',
            isGlass ? 'border-[0.5px] border-white/20 bg-white/10' : 'bg-ios-fill',
          ].join(' ')}
        >
          <CloseIcon size={15} color={isGlass ? '#ffffff' : IOS_COLORS.secondary} />
        </Pressable>
      </View>

      <ScrollView
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: 8 }}
      >
        {children}
      </ScrollView>

      {!!footer && <View className="mt-3">{footer}</View>}
    </>
  );
}
