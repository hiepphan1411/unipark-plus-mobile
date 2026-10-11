import React, { useRef } from 'react';
import { ActivityIndicator, View } from 'react-native';
import type { GestureResponderEvent, PressableProps } from 'react-native';
import { useDisplaySizes, useTheme } from '../../core/config/theme';
import type { IosColors } from '../../core/config/theme';
import { useLoadingStore } from '../store/loading.store';
import { PressableScale } from './motion';
import { Text } from './Text';

// ============================================================
// Nút bấm dùng chung cho toàn app.
//
// Variant mô tả *vai trò* chứ không mô tả màu. Hình viên thuốc bo tròn hẳn như iOS 26;
// màu nền/chữ đi theo token nên chạy đúng ở cả chế độ sáng lẫn tối.
// ============================================================

/**
 * Bốn variant cuối chỉ dùng trong FeatureCard (lấy qua `useFeatureCardTheme()`, không tự chọn):
 * `contrast`/`translucent` trên nền màu nhấn, `onDark` trên nền tối (Cực quang, Titan),
 * `ink`/`onLight` trên nền sáng cố định (Xà cừ).
 */
export type ButtonVariant =
  | 'primary'
  | 'secondary'
  | 'neutral'
  | 'destructive'
  | 'contrast'
  | 'translucent'
  | 'onDark'
  | 'ink'
  | 'onLight';

export type ButtonSize = 'lg' | 'md' | 'sm';

export interface ButtonProps extends Omit<PressableProps, 'children' | 'style'> {
  title: string;
  variant?: ButtonVariant;
  size?: ButtonSize;
  isLoading?: boolean;
  leftIcon?: React.ReactNode;
  rightIcon?: React.ReactNode;
  fullWidth?: boolean;
  className?: string;
}

const SIZE_CLASS: Record<ButtonSize, string> = {
  lg: 'px-5',
  md: 'px-4',
  sm: 'px-[14px]',
};

/** Chiều cao ở cỡ hiển thị "Vừa" - nhân theo hệ số thành phần trong Cài đặt. */
const BUTTON_HEIGHT: Record<ButtonSize, number> = { lg: 52, md: 44, sm: 34 };

const TEXT_SIZE_CLASS: Record<ButtonSize, string> = {
  lg: 'text-[17px]',
  md: 'text-[15px]',
  sm: 'text-[14px]',
};

const CONTAINER_CLASS: Record<ButtonVariant, string> = {
  primary: 'bg-primary',
  secondary: 'bg-primary/[0.12]',
  neutral: 'bg-ios-fill',
  destructive: 'bg-ios-red',
  contrast: 'bg-on-primary',
  translucent: 'bg-on-primary/[0.18]',
  onDark: 'bg-white/[0.16]',
  ink: 'bg-black/85',
  onLight: 'bg-black/[0.07]',
};

const TEXT_CLASS: Record<ButtonVariant, string> = {
  primary: 'text-on-primary',
  secondary: 'text-primary',
  neutral: 'text-ios-label',
  destructive: 'text-white',
  // primary-dark: nền thẻ là màu nhấn nên chữ trên nút trắng cần tông đậm hơn mới đủ tương phản.
  contrast: 'text-primary-dark',
  translucent: 'text-on-primary',
  onDark: 'text-white',
  ink: 'text-white',
  onLight: 'text-black/80',
};

/**
 * Nút đặc thường bị khoá thì đổi sang nền xám trung tính + chữ xám như iOS, thay vì làm mờ cả
 * khối (màu nhấn mờ 40% ra xanh bạc / xanh đục, trông như lỗi). Các variant trong FeatureCard
 * nằm trên nền màu nên vẫn làm mờ.
 */
const MUTED_WHEN_DISABLED: ReadonlySet<ButtonVariant> = new Set<ButtonVariant>([
  'primary',
  'secondary',
  'neutral',
  'destructive',
]);

/** Class nền + chữ của một variant - cho ảnh xem trước dựng nút thu nhỏ đúng màu nút thật. */
export function buttonVariantClasses(variant: ButtonVariant): { container: string; text: string } {
  return { container: CONTAINER_CLASS[variant], text: TEXT_CLASS[variant] };
}

/** Màu của spinner/icon mặc định theo từng variant. */
export function buttonForegroundColor(
  variant: ButtonVariant,
  palette: { primary: string; primaryDark: string; onPrimary: string },
  ios: Pick<IosColors, 'label'>
): string {
  switch (variant) {
    case 'primary':
      return palette.onPrimary;
    case 'secondary':
      return palette.primary;
    case 'neutral':
      return ios.label;
    case 'destructive':
      return '#ffffff';
    case 'contrast':
      return palette.primaryDark;
    case 'translucent':
      return palette.onPrimary;
    case 'onDark':
    case 'ink':
      return '#ffffff';
    case 'onLight':
      return 'rgba(0,0,0,0.8)';
  }
}

export function Button({
  title,
  variant = 'primary',
  size = 'lg',
  isLoading = false,
  leftIcon,
  rightIcon,
  fullWidth = true,
  disabled,
  className = '',
  onPress,
  ...pressableProps
}: ButtonProps) {
  const { palette, ios } = useTheme();
  const { component } = useDisplaySizes();
  const isGlobalLoading = useLoadingStore((s) => s.isLoading);
  const isDisabled = disabled || isLoading || isGlobalLoading;
  // Đang tải thì giữ màu và hiện vòng xoay; chỉ nút bị khoá thật mới chuyển sang xám
  const isMuted = !!disabled && !isLoading && MUTED_WHEN_DISABLED.has(variant);
  const lastPressRef = useRef(0);

  const handlePress = (e: GestureResponderEvent) => {
    const now = Date.now();
    if (now - lastPressRef.current < 500) {
      return;
    }
    lastPressRef.current = now;
    onPress?.(e);
  };

  return (
    <PressableScale
      accessibilityRole="button"
      disabled={isDisabled}
      scaleTo={0.97}
      dimTo={0.85}
      style={fullWidth ? { width: '100%' } : undefined}
      contentStyle={{ height: Math.round(BUTTON_HEIGHT[size] * component) }}
      className={[
        'flex-row items-center justify-center gap-2',
        'rounded-full',
        SIZE_CLASS[size],
        isMuted ? 'bg-ios-fill' : CONTAINER_CLASS[variant],
        isDisabled && !isMuted && !isLoading ? 'opacity-40' : '',
        className,
      ]
        .filter(Boolean)
        .join(' ')}
      onPress={handlePress}
      {...pressableProps}
    >
      {isLoading ? (
        <ActivityIndicator color={buttonForegroundColor(variant, palette, ios)} />
      ) : (
        <>
          {leftIcon}
          <Text
            numberOfLines={1}
            className={[
              'font-semibold tracking-tight',
              TEXT_SIZE_CLASS[size],
              isMuted ? 'text-ios-tertiary' : TEXT_CLASS[variant],
            ].join(' ')}
          >
            {title}
          </Text>
          {rightIcon}
        </>
      )}
    </PressableScale>
  );
}

/** Nút chỉ có chữ, dùng cho hành động phụ (Bỏ qua, Để sau, Đổi email…). */
export function TextButton({
  title,
  tone = 'primary',
  className = '',
  disabled,
  onPress,
  ...pressableProps
}: Omit<ButtonProps, 'variant' | 'size' | 'isLoading' | 'fullWidth'> & {
  tone?: 'primary' | 'muted' | 'danger';
  disabled?: boolean;
}) {
  const isGlobalLoading = useLoadingStore((s) => s.isLoading);
  const isDisabled = disabled || isGlobalLoading;
  const lastPressRef = useRef(0);

  const toneClass =
    tone === 'muted' ? 'text-ios-secondary' : tone === 'danger' ? 'text-ios-red' : 'text-primary';

  const handlePress = (e: GestureResponderEvent) => {
    const now = Date.now();
    if (now - lastPressRef.current < 500) {
      return;
    }
    lastPressRef.current = now;
    onPress?.(e);
  };

  return (
    <PressableScale
      accessibilityRole="button"
      disabled={isDisabled}
      scaleTo={0.94}
      dimTo={0.6}
      className={['py-2', isDisabled ? 'opacity-40' : '', className].filter(Boolean).join(' ')}
      onPress={handlePress}
      {...pressableProps}
    >
      <View>
        <Text className={['text-[15px] font-semibold tracking-tight', toneClass].join(' ')}>
          {title}
        </Text>
      </View>
    </PressableScale>
  );
}
