import React, { forwardRef } from 'react';
import { Pressable, Text, TextInput, View } from 'react-native';
import type { TextInputProps } from 'react-native';
import { IOS_COLORS } from '../../core/config/theme';
import { CheckCircleIcon, EyeIcon, EyeOffIcon } from './icons';

// ============================================================
// Ô nhập liệu kiểu iOS: thẻ trắng bo góc, nhãn nhỏ phía trên,
// icon trái, dấu hợp lệ / nút hiện mật khẩu ở bên phải.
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
    ...inputProps
  },
  ref
) {
  return (
    <View>
      <View
        className={[
          'flex-row items-center gap-3 px-4 py-[14px]',
          embedded ? '' : 'overflow-hidden rounded-[14px] bg-ios-card',
          error ? 'border border-ios-red' : '',
          className,
        ]
          .filter(Boolean)
          .join(' ')}
      >
        {leftIcon}
        <View className="min-w-0 flex-1">
          {!!label && (
            <Text className="text-[11.5px] font-semibold tracking-tight text-ios-secondary">
              {label}
            </Text>
          )}
          <TextInput
            ref={ref}
            placeholderTextColor={IOS_COLORS.tertiary}
            className="mt-[2px] p-0 text-[16px] font-medium text-ios-label"
            {...inputProps}
          />
        </View>
        {togglePassword ? (
          <Pressable onPress={onTogglePassword} hitSlop={10} className="active:opacity-60">
            {passwordVisible ? (
              <EyeOffIcon size={19} color={IOS_COLORS.secondary} />
            ) : (
              <EyeIcon size={19} color={IOS_COLORS.secondary} />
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

/** Gom nhiều TextField embedded vào chung một thẻ trắng, có vạch ngăn giữa các dòng. */
export function FieldGroup({
  children,
  className = '',
}: {
  children: React.ReactNode;
  className?: string;
}) {
  const items = React.Children.toArray(children).filter(Boolean);
  return (
    <View className={['overflow-hidden rounded-[14px] bg-ios-card', className].join(' ')}>
      {items.map((child, index) => (
        <View key={index}>
          {child}
          {index < items.length - 1 && (
            <View className="ml-[52px] h-[0.5px] bg-ios-separator" />
          )}
        </View>
      ))}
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
  return (
    <View>
      {!!label && (
        <Text className="mb-[7px] ml-1 text-[11.5px] font-semibold tracking-tight text-ios-secondary">
          {label}
        </Text>
      )}
      <View className="flex-row gap-2">
        {options.map((option) => {
          const active = option.value === value;
          return (
            <Pressable
              key={option.value}
              onPress={() => onChange(option.value)}
              className={[
                'h-11 flex-1 items-center justify-center rounded-[12px] active:opacity-70',
                active ? 'bg-primary' : 'bg-ios-card',
              ].join(' ')}
            >
              <Text
                numberOfLines={1}
                className={[
                  'text-[14.5px] font-semibold tracking-tight',
                  active ? 'text-on-primary' : 'text-ios-label',
                ].join(' ')}
              >
                {option.label}
              </Text>
            </Pressable>
          );
        })}
      </View>
      {!!error && (
        <Text className="ml-1 mt-[6px] text-[12.5px] font-medium text-ios-red">{error}</Text>
      )}
    </View>
  );
}
