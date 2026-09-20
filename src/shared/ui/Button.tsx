import React, { useRef } from 'react';
import { ActivityIndicator, Text, View } from 'react-native';
import type { GestureResponderEvent, PressableProps } from 'react-native';
import { useTheme } from '../../core/config/theme';
import { useLoadingStore } from '../store/loading.store';
import { PressableScale } from './motion';

// ============================================================
// Nút bấm dùng chung cho toàn app.
//
// Variant mô tả *vai trò* chứ không mô tả màu: cùng một `variant="primary"`
// sẽ ra nút đặc màu nhấn ở HIG và nút trắng nổi trên nền tối ở Liquid Glass.
// Nhờ vậy màn hình không phải rẽ nhánh theo phong cách.
// ============================================================

export type ButtonVariant =
  | 'primary'
  | 'secondary'
  | 'neutral'
  | 'destructive'
  | 'glass'
  | 'glass-solid';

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
  lg: 'h-[52px] rounded-[16px] px-5',
  md: 'h-11 rounded-[13px] px-4',
  sm: 'h-9 rounded-[11px] px-3',
};

const TEXT_SIZE_CLASS: Record<ButtonSize, string> = {
  lg: 'text-[17px]',
  md: 'text-[14.5px]',
  sm: 'text-[13px]',
};

const LIGHT_CONTAINER: Record<ButtonVariant, string> = {
  primary: 'bg-primary',
  secondary: 'bg-primary/10',
  neutral: 'border border-black/[0.08] bg-white',
  destructive: 'bg-ios-red',
  glass: 'border-[0.5px] border-white/35 bg-white/[0.16]',
  'glass-solid': 'bg-white',
};

const DARK_CONTAINER: Record<ButtonVariant, string> = {
  primary: 'bg-white',
  secondary: 'border-[0.5px] border-white/35 bg-white/[0.16]',
  neutral: 'border-[0.5px] border-white/25 bg-white/[0.10]',
  destructive: 'bg-ios-red',
  glass: 'border-[0.5px] border-white/35 bg-white/[0.16]',
  'glass-solid': 'bg-white',
};

const LIGHT_TEXT: Record<ButtonVariant, string> = {
  primary: 'text-on-primary',
  secondary: 'text-primary',
  neutral: 'text-ios-label',
  destructive: 'text-white',
  glass: 'text-white',
  'glass-solid': 'text-glass-deep',
};

const DARK_TEXT: Record<ButtonVariant, string> = {
  primary: 'text-glass-deep',
  secondary: 'text-white',
  neutral: 'text-white',
  destructive: 'text-white',
  glass: 'text-white',
  'glass-solid': 'text-glass-deep',
};

/** Màu của spinner/icon mặc định theo từng variant và phong cách đang bật. */
export function buttonForegroundColor(
  variant: ButtonVariant,
  palette: { primary: string; primaryLight: string; onPrimary: string; glassDeep: string },
  isGlass = false
): string {
  if (isGlass) {
    switch (variant) {
      case 'primary':
      case 'glass-solid':
        return palette.glassDeep;
      case 'destructive':
        return '#ffffff';
      default:
        return '#ffffff';
    }
  }

  switch (variant) {
    case 'primary':
      return palette.onPrimary;
    case 'secondary':
      return palette.primary;
    case 'neutral':
      return '#000000';
    case 'destructive':
      return '#ffffff';
    case 'glass':
      return '#ffffff';
    case 'glass-solid':
      return palette.glassDeep;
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
  const { palette, isGlass } = useTheme();
  const isGlobalLoading = useLoadingStore((s) => s.isLoading);
  const isDisabled = disabled || isLoading || isGlobalLoading;
  const lastPressRef = useRef(0);

  const containerClass = isGlass ? DARK_CONTAINER[variant] : LIGHT_CONTAINER[variant];
  const textClass = isGlass ? DARK_TEXT[variant] : LIGHT_TEXT[variant];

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
      dimTo={0.88}
      style={fullWidth ? { width: '100%' } : undefined}
      className={[
        'flex-row items-center justify-center gap-2',
        SIZE_CLASS[size],
        containerClass,
        isDisabled ? 'opacity-40' : '',
        className,
      ]
        .filter(Boolean)
        .join(' ')}
      onPress={handlePress}
      {...pressableProps}
    >
      {isLoading ? (
        <ActivityIndicator color={buttonForegroundColor(variant, palette, isGlass)} />
      ) : (
        <>
          {leftIcon}
          <Text
            numberOfLines={1}
            className={[
              'font-semibold tracking-tight',
              TEXT_SIZE_CLASS[size],
              textClass,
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
  tone?: 'primary' | 'muted' | 'danger' | 'onGlass';
  disabled?: boolean;
}) {
  const { isGlass } = useTheme();
  const isGlobalLoading = useLoadingStore((s) => s.isLoading);
  const isDisabled = disabled || isGlobalLoading;
  const lastPressRef = useRef(0);

  const toneClass =
    tone === 'muted'
      ? isGlass
        ? 'text-white/60'
        : 'text-ios-secondary'
      : tone === 'danger'
        ? 'text-ios-red'
        : tone === 'onGlass' || isGlass
          ? 'text-primary-light'
          : 'text-primary';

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

