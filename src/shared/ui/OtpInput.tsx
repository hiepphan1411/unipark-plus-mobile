import React, { useEffect, useRef } from 'react';
import { Pressable, Text, TextInput, View } from 'react-native';
import { useTheme } from '../../core/config/theme';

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
  /** true khi đặt trên nền tối của Liquid Glass. */
  onDark?: boolean;
  onComplete?: (value: string) => void;
}

export function OtpInput({
  value,
  onChange,
  length = OTP_LENGTH,
  autoFocus = true,
  onDark,
  onComplete,
}: OtpInputProps) {
  const inputRef = useRef<TextInput>(null);
  const { isGlass } = useTheme();
  const dark = onDark ?? isGlass;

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
              className={[
                'h-[58px] flex-1 items-center justify-center rounded-[12px]',
                dark ? 'bg-white/[0.14]' : 'bg-ios-card',
                isActive
                  ? dark
                    ? 'border-2 border-white/70'
                    : 'border-2 border-primary'
                  : dark
                    ? 'border-[0.5px] border-white/25'
                    : 'border border-black/[0.08]',
              ].join(' ')}
            >
              <Text
                className={[
                  'text-[24px] font-semibold tracking-tight',
                  dark ? 'text-white' : 'text-ios-label',
                ].join(' ')}
              >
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
        className="absolute h-[58px] w-full opacity-0"
      />
    </View>
  );
}
