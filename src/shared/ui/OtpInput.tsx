import React, { useEffect, useRef } from 'react';
import { Pressable, TextInput, View } from 'react-native';
import { useDisplaySizes, useTheme } from '../../core/config/theme';
import { Text } from './Text';

// ============================================================
// Ô nhập OTP: vẽ N ô vuông, ô đang nhập viền màu nhấn.
// Thực chất chỉ có 1 TextInput trong suốt phủ lên để bắt bàn phím số.
// ============================================================

export const OTP_LENGTH = 6;

export interface OtpInputProps {
  value: string;
  onChange: (value: string) => void;
  length?: number;
  autoFocus?: boolean;
  onComplete?: (value: string) => void;
}

export function OtpInput({
  value,
  onChange,
  length = OTP_LENGTH,
  autoFocus = true,
  onComplete,
}: OtpInputProps) {
  const inputRef = useRef<TextInput>(null);
  const { isDark } = useTheme();
  const { component } = useDisplaySizes();
  const boxHeight = Math.round(58 * component);

  const onCompleteRef = useRef(onComplete);
  onCompleteRef.current = onComplete;
  const lastSubmittedRef = useRef<string>('');

  useEffect(() => {
    if (value.length === length && lastSubmittedRef.current !== value) {
      lastSubmittedRef.current = value;
      onCompleteRef.current?.(value);
    } else if (value.length < length) {
      lastSubmittedRef.current = '';
    }
  }, [value, length]);

  // onComplete chỉ gọi từ effect phía trên (có chặn gửi trùng) - gọi thêm ở đây sẽ gửi OTP 2 lần
  const handleChange = (text: string) => {
    onChange(text.replace(/\D/g, '').slice(0, length));
  };

  return (
    <View>
      <Pressable onPress={() => inputRef.current?.focus()} className="flex-row gap-[10px]">
        {Array.from({ length }).map((_, index) => {
          const char = value[index] ?? '';
          const isActive = index === value.length;
          return (
            <View
              key={index}
              style={{ height: boxHeight }}
              className={[
                'flex-1 items-center justify-center rounded-[16px] bg-ios-card',
                isActive ? 'border-2 border-primary' : 'border-2 border-transparent',
              ].join(' ')}
            >
              <Text className="text-[24px] font-semibold tracking-tight text-ios-label">
                {char}
              </Text>
            </View>
          );
        })}
      </Pressable>

      <TextInput
        ref={inputRef}
        value={value}
        onChangeText={handleChange}
        keyboardType="number-pad"
        textContentType="oneTimeCode"
        autoComplete="sms-otp"
        maxLength={length}
        autoFocus={autoFocus}
        caretHidden
        keyboardAppearance={isDark ? 'dark' : 'light'}
        style={{ height: boxHeight }}
        className="absolute w-full opacity-0"
      />
    </View>
  );
}
