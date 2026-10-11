import React, { forwardRef, useImperativeHandle, useRef, useState } from 'react';
import { Pressable, TextInput, View } from 'react-native';
import type { TextInputProps } from 'react-native';
import { useDisplaySizes, useTheme } from '../../core/config/theme';
import { CheckCircleIcon, EyeIcon, EyeOffIcon } from './icons';
import { useKeyboardAwareField } from './keyboard';
import { PressableScale } from './motion';
import { Text } from './Text';

// ============================================================
// Ô nhập liệu kiểu iOS: thẻ bo góc, nhãn nhỏ phía trên, icon trái,
// dấu hợp lệ / nút hiện mật khẩu ở bên phải. Ô đứng riêng có viền màu nhấn nhạt khi đang nhập.
// Nhiều field liền nhau thì bọc trong <FieldGroup> để dùng chung 1 thẻ.
// Ô nằm trong KeyboardAwareScrollView tự được cuộn lên trên bàn phím khi chạm vào.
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
  const { ios, isDark, palette } = useTheme();
  const { body, component } = useDisplaySizes();
  const keyboardScroll = useKeyboardAwareField();
  const inputRef = useRef<TextInput>(null);
  const [focused, setFocused] = useState(false);

  useImperativeHandle(ref, () => inputRef.current as TextInput);

  return (
    <View>
      <View
        style={{ paddingVertical: Math.round(12 * component) }}
        className={[
          'flex-row items-center gap-3 px-4',
          embedded
            ? focused
              ? 'bg-ios-ink/[0.03]'
              : ''
            : [
                'overflow-hidden rounded-[20px] border bg-ios-card',
                error ? 'border-ios-red' : focused ? 'border-primary/40' : 'border-transparent',
              ].join(' '),
          className,
        ]
          .filter(Boolean)
          .join(' ')}
      >
        {leftIcon}
        <View className="min-w-0 flex-1">
          {!!label && (
            <Text className="text-[12px] font-medium text-ios-secondary">{label}</Text>
          )}
          <TextInput
            ref={inputRef}
            placeholderTextColor={ios.tertiary}
            selectionColor={palette.primary}
            keyboardAppearance={isDark ? 'dark' : 'light'}
            onFocus={(event) => {
              setFocused(true);
              keyboardScroll?.onFieldFocus(inputRef.current);
              onFocus?.(event);
            }}
            onBlur={(event) => {
              setFocused(false);
              onBlur?.(event);
            }}
            className="mt-[2px] p-0 text-ios-label"
            {...inputProps}
            // Cỡ chữ đặt qua style để nhân theo "Cỡ hiển thị" (TextInput không đi qua Text chung).
            style={[{ fontSize: 16.5 * body }, inputProps.style]}
          />
        </View>
        {togglePassword ? (
          <Pressable onPress={onTogglePassword} hitSlop={10} className="active:opacity-60">
            {passwordVisible ? (
              <EyeOffIcon size={20} color={ios.secondary} />
            ) : (
              <EyeIcon size={20} color={ios.secondary} />
            )}
          </Pressable>
        ) : (
          isValid && <CheckCircleIcon size={18} color={ios.green} />
        )}
      </View>
      {!!error && (
        <Text
          className={[
            'mt-[6px] text-[13px] text-ios-red',
            embedded ? 'mb-2 ml-[52px]' : 'ml-4',
          ].join(' ')}
        >
          {error}
        </Text>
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
  const items = React.Children.toArray(children).filter(Boolean);

  return (
    <View className={['overflow-hidden rounded-[22px] bg-ios-card', className].join(' ')}>
      {items.map((child, index) => (
        <View key={index}>
          {child}
          {index < items.length - 1 && <View className="ml-[52px] h-[0.5px] bg-ios-separator" />}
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
  const { component } = useDisplaySizes();

  return (
    <View>
      {!!label && (
        <Text className="mb-[7px] ml-4 text-[13px] font-medium text-ios-secondary">{label}</Text>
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
              contentStyle={{ height: Math.round(44 * component) }}
              className={[
                'items-center justify-center rounded-full px-2',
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
            </PressableScale>
          );
        })}
      </View>
      {!!error && <Text className="ml-4 mt-[6px] text-[13px] text-ios-red">{error}</Text>}
    </View>
  );
}
