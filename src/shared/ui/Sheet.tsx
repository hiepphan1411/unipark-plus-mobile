import React, { useEffect, useRef, useState } from 'react';
import { Platform, Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  runOnJS,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { useTranslation } from '../../core/config/i18n';
import { useTheme } from '../../core/config/theme';
import { CloseIcon } from './icons';
import { KEYBOARD_EASING, KeyboardAwareScrollView, useKeyboardMetrics } from './keyboard';
import { Animated, IOS_SPRING, TIMING_FAST } from './motion';
import { Portal, useHardwareBack } from './Portal';
import { Text } from './Text';

// ============================================================
// Bảng trượt từ dưới lên (bottom sheet) kiểu iOS – dùng cho form khai báo xe,
// cấu hình máy chủ, chi tiết lượt gửi, mã chuyển khoản…
//
// Vẽ qua Portal ở cửa sổ chính thay vì Modal (xem Portal.tsx) để nhận được sự kiện bàn
// phím: bàn phím mở thì cả bảng trượt lên ngay trên mép bàn phím và tự co chiều cao, ô đang
// nhập được cuộn vào khung nhìn. Chạy bằng lò xo để nhịp trượt khớp với phần còn lại của app.
// ============================================================

interface SheetProps {
  visible: boolean;
  onClose: () => void;
  title: string;
  description?: string;
  children: React.ReactNode;
  footer?: React.ReactNode;
}

export function Sheet(props: SheetProps) {
  // Giữ bảng sống thêm một nhịp sau khi visible=false để còn kịp chạy hoạt ảnh đóng.
  const [exited, setExited] = useState(!props.visible);

  useEffect(() => {
    if (props.visible) {
      setExited(false);
    }
  }, [props.visible]);

  if (!props.visible && exited) {
    return null;
  }

  return (
    <Portal>
      <SheetOverlay {...props} onExited={() => setExited(true)} />
    </Portal>
  );
}

/** Khoảng hở tối thiểu giữa mép trên bảng và vùng an toàn phía trên. */
const TOP_GAP = 12;

function SheetOverlay({
  visible,
  onClose,
  onExited,
  title,
  description,
  children,
  footer,
}: SheetProps & { onExited: () => void }) {
  const insets = useSafeAreaInsets();
  const { t } = useTranslation();
  const { ios } = useTheme();
  const keyboard = useKeyboardMetrics();

  const rootRef = useRef<View>(null);
  const [frame, setFrame] = useState({ bottom: 0, height: 0 });

  const progress = useSharedValue(0);
  const lift = useSharedValue(0);

  const onExitedRef = useRef(onExited);
  onExitedRef.current = onExited;
  const notifyExited = () => onExitedRef.current();

  useEffect(() => {
    if (visible) {
      progress.value = withSpring(1, IOS_SPRING);
      return;
    }
    progress.value = withTiming(0, TIMING_FAST, (finished) => {
      if (finished) {
        runOnJS(notifyExited)();
      }
    });
    // notifyExited đọc onExited qua ref nên không cần nằm trong deps.
  }, [visible, progress]);

  useHardwareBack(visible, onClose);

  // Phần bị bàn phím che tính theo toạ độ cửa sổ. Android báo chiều cao không gồm thanh điều
  // hướng, nên chặn trên bằng chiều cao + inset đáy để lỡ toạ độ lệch cũng không đẩy quá đà.
  const keyboardOpen = keyboard.height > 0;
  const covered = keyboardOpen
    ? Math.min(
        Math.max(keyboard.height, frame.bottom - keyboard.top),
        keyboard.height + insets.bottom
      )
    : 0;

  useEffect(() => {
    lift.value = withTiming(covered, { duration: keyboard.duration, easing: KEYBOARD_EASING });
  }, [covered, keyboard.duration, lift]);

  const backdropStyle = useAnimatedStyle(() => ({ opacity: progress.value }));

  const maxHeight = frame.height - insets.top - TOP_GAP;
  const panelStyle = useAnimatedStyle(() => ({
    bottom: lift.value,
    maxHeight: maxHeight > 0 ? maxHeight - lift.value : undefined,
    transform: [{ translateY: (1 - progress.value) * 640 }],
  }));

  return (
    <View
      ref={rootRef}
      collapsable={false}
      pointerEvents={visible ? 'auto' : 'none'}
      style={StyleSheet.absoluteFill}
      onLayout={() => {
        rootRef.current?.measureInWindow((_x, y, _w, height) => {
          setFrame({ bottom: y + height, height });
        });
      }}
      accessibilityViewIsModal
    >
      <Animated.View style={[StyleSheet.absoluteFill, backdropStyle]}>
        <Pressable
          className="flex-1 bg-black/40"
          onPress={onClose}
          accessibilityRole="button"
          accessibilityLabel={t('common.close')}
        />
      </Animated.View>

      <Animated.View
        style={[
          {
            position: 'absolute',
            left: 0,
            right: 0,
            overflow: 'hidden',
            borderTopLeftRadius: 32,
            borderTopRightRadius: 32,
          },
          panelStyle,
        ]}
      >
        <View
          style={{ paddingBottom: keyboardOpen ? 12 : insets.bottom + 16 }}
          className="shrink bg-ios-bg px-4 pt-[10px]"
        >
          <View className="mb-3 h-[5px] w-9 self-center rounded-full bg-ios-quaternary" />

          <View className="mb-4 flex-row items-start gap-3 px-1">
            <View className="min-w-0 flex-1">
              <Text className="text-[22px] font-bold tracking-tight text-ios-label">{title}</Text>
              {!!description && (
                <Text className="mt-[6px] text-[14px] leading-[19px] text-ios-secondary">
                  {description}
                </Text>
              )}
            </View>
            <Pressable
              onPress={onClose}
              hitSlop={10}
              accessibilityRole="button"
              accessibilityLabel={t('common.close')}
              className="h-[30px] w-[30px] items-center justify-center rounded-full bg-ios-fill active:opacity-60"
            >
              <CloseIcon size={14} color={ios.secondary} strokeWidth={2.6} />
            </Pressable>
          </View>

          <KeyboardAwareScrollView
            keyboardSpacer={false}
            revealDelay={keyboard.duration + 40}
            containerStyle={{ flexShrink: 1 }}
            showsVerticalScrollIndicator={false}
            contentContainerStyle={{ paddingBottom: 8 }}
            // Kéo nội dung xuống là cất bàn phím, như bảng trượt của iOS.
            keyboardDismissMode={Platform.OS === 'ios' ? 'interactive' : 'on-drag'}
          >
            {children}
          </KeyboardAwareScrollView>

          {!!footer && <View className="mt-3">{footer}</View>}
        </View>
      </Animated.View>
    </View>
  );
}
