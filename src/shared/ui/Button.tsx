import React from 'react';
import { ActivityIndicator, Pressable, Text, View } from 'react-native';
import type { PressableProps } from 'react-native';
import { useTheme } from '../../core/config/theme';

// ============================================================
// Nút bấm dùng chung cho toàn app.
// - variant "primary" luôn lấy màu nhấn của theme đang chọn
// - variant "glass" dành cho nền tối của phong cách Liquid Glass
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
  lg: 'h-[52px] rounded-[14px] px-5',
  md: 'h-11 rounded-[11px] px-4',
  sm: 'h-9 rounded-[10px] px-3',
};

const TEXT_SIZE_CLASS: Record<ButtonSize, string> = {
  lg: 'text-[17px]',
  md: 'text-[14.5px]',
  sm: 'text-[13px]',
};

const CONTAINER_CLASS: Record<ButtonVariant, string> = {
  primary: 'bg-primary active:opacity-85',
  secondary: 'bg-primary/10 active:bg-primary/20',
  neutral: 'border border-black/[0.08] bg-white active:opacity-85',
  destructive: 'bg-ios-red active:opacity-85',
  glass: 'border-[0.5px] border-white/35 bg-white/[0.16] active:bg-white/25',
  'glass-solid': 'bg-white active:opacity-90',
};

const TEXT_CLASS: Record<ButtonVariant, string> = {
  primary: 'text-on-primary',
  secondary: 'text-primary',
  neutral: 'text-ios-label',
  destructive: 'text-white',
  glass: 'text-white',
  'glass-solid': 'text-glass-deep',
};

/** Màu của spinner/icon mặc định theo từng variant. */
export function buttonForegroundColor(
  variant: ButtonVariant,
  palette: { primary: string; onPrimary: string; glassDeep: string }
): string {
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
  ...pressableProps
}: ButtonProps) {
  const { palette } = useTheme();
  const isDisabled = disabled || isLoading;

  return (
    <Pressable
      accessibilityRole="button"
      disabled={isDisabled}
      className={[
        'flex-row items-center justify-center gap-2',
        SIZE_CLASS[size],
        CONTAINER_CLASS[variant],
        fullWidth ? 'w-full' : '',
        isDisabled ? 'opacity-40' : '',
        className,
      ]
        .filter(Boolean)
        .join(' ')}
      {...pressableProps}
    >
      {isLoading ? (
        <ActivityIndicator color={buttonForegroundColor(variant, palette)} />
      ) : (
        <>
          {leftIcon}
          <Text
            numberOfLines={1}
            className={[
              'font-semibold tracking-tight',
              TEXT_SIZE_CLASS[size],
              TEXT_CLASS[variant],
            ].join(' ')}
          >
            {title}
          </Text>
          {rightIcon}
        </>
      )}
    </Pressable>
  );
}

/** Nút chỉ có chữ, dùng cho hành động phụ (Bỏ qua, Để sau, Đổi email…). */
export function TextButton({
  title,
  tone = 'primary',
  className = '',
  ...pressableProps
}: Omit<ButtonProps, 'variant' | 'size' | 'isLoading' | 'fullWidth'> & {
  tone?: 'primary' | 'muted' | 'danger' | 'onGlass';
}) {
  const toneClass =
    tone === 'muted'
      ? 'text-ios-secondary'
      : tone === 'danger'
        ? 'text-ios-red'
        : tone === 'onGlass'
          ? 'text-primary-light'
          : 'text-primary';

  return (
    <Pressable
      accessibilityRole="button"
      className={['py-2 active:opacity-60', className].filter(Boolean).join(' ')}
      {...pressableProps}
    >
      <View>
        <Text className={['text-[15px] font-semibold tracking-tight', toneClass].join(' ')}>
          {title}
        </Text>
      </View>
    </Pressable>
  );
}
