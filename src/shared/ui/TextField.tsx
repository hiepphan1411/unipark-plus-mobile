import React, { forwardRef, useState } from 'react';
import { Pressable, Text, TextInput, View } from 'react-native';
import type { TextInputProps } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { IOS_COLORS, useTheme } from '../../core/config/theme';
import { BlurView } from './blur';
import { CheckCircleIcon, EyeIcon, EyeOffIcon } from './icons';
import { PressableScale } from './motion';

// ============================================================
// Ô nhập liệu kiểu iOS: thẻ bo góc, nhãn nhỏ phía trên, icon trái,
// dấu hợp lệ / nút hiện mật khẩu ở bên phải.
//
// Ở Liquid Glass thẻ đổi sang mặt kính mờ trên nền tối; ô đang gõ sáng lên
// một chút để biết con trỏ đang ở đâu.
// Nhiều field liền nhau thì bọc trong <FieldGroup> để dùng chung 1 thẻ.
// ============================================================

export interface TextFieldProps extends Omit<TextInputProps, 'className'> {
  label?: string;
  leftIcon?: React.ReactNode;
  /** Hiện dấu tích xanh khi dữ liệu đã hợp lệ. */
  isValid?: boolean;
  error?: string;
  /** true khi field nằm trong FieldGroup – bỏ nền/bo góc riêng. */
  embedded?: boolean;
  /** Hiện nút con mắt để bật/tắt che mật khẩu. */
  togglePassword?: boolean;
  onTogglePassword?: () => void;
  passwordVisible?: boolean;
  className?: string;
}

export const TextField = forwardRef<TextInput, TextFieldProps>(function TextField(
  {
    label,
    leftIcon,
    isValid,
    error,
    embedded = false,
    togglePassword = false,
    onTogglePassword,
    passwordVisible,
    className = '',
    onFocus,
    onBlur,
    ...inputProps
  },
  ref
) {
  const { isGlass } = useTheme();
  const [focused, setFocused] = useState(false);

  return (
    <View>
      <View
        className={[
          'flex-row items-center gap-3 px-4 py-[13px]',
          embedded
            ? focused
              ? isGlass
                ? 'bg-white/[0.08]'
                : 'bg-primary/[0.03]'
              : ''
            : isGlass
              ? 'overflow-hidden rounded-[16px] border-[0.5px] border-white/25 bg-white/[0.12]'
              : 'overflow-hidden rounded-[16px] bg-ios-card',
          error ? 'border border-ios-red' : '',
          className,
        ]
          .filter(Boolean)
          .join(' ')}
      >
        {leftIcon}
        <View className="min-w-0 flex-1">
          {!!label && (
            <Text
              className={[
                'text-[11.5px] font-semibold tracking-tight',
                isGlass ? 'text-white/55' : 'text-ios-secondary',
              ].join(' ')}
            >
              {label}
            </Text>
          )}
          <TextInput
            ref={ref}
            placeholderTextColor={isGlass ? 'rgba(255,255,255,0.35)' : IOS_COLORS.tertiary}
            selectionColor={isGlass ? '#ffffff' : undefined}
            onFocus={(event) => {
              setFocused(true);
              onFocus?.(event);
            }}
            onBlur={(event) => {
              setFocused(false);
              onBlur?.(event);
            }}
            className={[
              'mt-[2px] p-0 text-[16px] font-medium',
              isGlass ? 'text-white' : 'text-ios-label',
            ].join(' ')}
            {...inputProps}
          />
        </View>
        {togglePassword ? (
          <Pressable onPress={onTogglePassword} hitSlop={10} className="active:opacity-60">
            {passwordVisible ? (
              <EyeOffIcon
                size={19}
                color={isGlass ? 'rgba(255,255,255,0.6)' : IOS_COLORS.secondary}
              />
            ) : (
              <EyeIcon
                size={19}
                color={isGlass ? 'rgba(255,255,255,0.6)' : IOS_COLORS.secondary}
              />
            )}
          </Pressable>
        ) : (
          isValid && <CheckCircleIcon size={18} color={IOS_COLORS.green} />
        )}
      </View>
      {!!error && (
        <Text className="ml-1 mt-[6px] text-[12.5px] font-medium text-ios-red">{error}</Text>
      )}
    </View>
  );
});

/** Gom nhiều TextField embedded vào chung một thẻ, có vạch ngăn giữa các dòng. */
export function FieldGroup({
  children,
  className = '',
}: {
  children: React.ReactNode;
  className?: string;
}) {
  const { isGlass } = useTheme();
  const items = React.Children.toArray(children).filter(Boolean);

  const rows = items.map((child, index) => (
    <View key={index}>
      {child}
      {index < items.length - 1 && (
        <View
          className={[
            'ml-[52px] h-[0.5px]',
            isGlass ? 'bg-white/15' : 'bg-ios-separator',
          ].join(' ')}
        />
      )}
    </View>
  ));

  if (!isGlass) {
    return (
      <View className={['overflow-hidden rounded-[16px] bg-ios-card', className].join(' ')}>
        {rows}
      </View>
    );
  }

  return (
    <View
      className={[
        'overflow-hidden rounded-[20px] border-[0.5px] border-white/25',
        className,
      ].join(' ')}
    >
      <BlurView intensity={26} tint="light" className="w-full">
        <LinearGradient
          colors={['rgba(255,255,255,0.20)', 'rgba(255,255,255,0.07)']}
          start={{ x: 0.1, y: 0 }}
          end={{ x: 0.9, y: 1 }}
        >
          <View pointerEvents="none" className="absolute left-0 right-0 top-0 h-[1px] bg-white/45" />
          {rows}
        </LinearGradient>
      </BlurView>
    </View>
  );
}

/** Hàng chọn 1 trong nhiều giá trị (giới tính, loại xe…) dạng chip. */
export function ChipGroup<T extends string>({
  options,
  value,
  onChange,
  label,
  error,
}: {
  options: { value: T; label: string }[];
  value: T | null;
  onChange: (value: T) => void;
  label?: string;
  error?: string;
}) {
  const { isGlass } = useTheme();

  return (
    <View>
      {!!label && (
        <Text
          className={[
            'mb-[7px] ml-1 text-[11.5px] font-semibold tracking-tight',
            isGlass ? 'text-white/55' : 'text-ios-secondary',
          ].join(' ')}
        >
          {label}
        </Text>
      )}
      <View className="flex-row gap-2">
        {options.map((option) => {
          const active = option.value === value;
          return (
            <PressableScale
              key={option.value}
              grow
              scaleTo={0.95}
              onPress={() => onChange(option.value)}
              className={[
                'h-11 items-center justify-center rounded-[13px]',
                active
                  ? isGlass
                    ? 'border-[0.5px] border-white/50 bg-white'
                    : 'bg-primary'
                  : isGlass
                    ? 'border-[0.5px] border-white/20 bg-white/10'
                    : 'bg-ios-card',
              ].join(' ')}
            >
              <Text
                numberOfLines={1}
                className={[
                  'text-[14.5px] font-semibold tracking-tight',
                  active
                    ? isGlass
                      ? 'text-glass-deep'
                      : 'text-on-primary'
                    : isGlass
                      ? 'text-white/80'
                      : 'text-ios-label',
                ].join(' ')}
              >
                {option.label}
              </Text>
            </PressableScale>
          );
        })}
      </View>
      {!!error && (
        <Text className="ml-1 mt-[6px] text-[12.5px] font-medium text-ios-red">{error}</Text>
      )}
    </View>
  );
}
