import React from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  Text,
  View,
} from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { IOS_COLORS, useTheme } from '../../core/config/theme';
import { GlassBackground } from './Glass';
import { ChevronLeftIcon } from './icons';
import { LogoMark } from './Logo';
import { Appear } from './motion';

// ============================================================
// Khung chung cho toàn bộ màn xác thực (đăng nhập, đăng ký, quên
// mật khẩu). Mọi màn dùng cùng một nhịp: logo/nút back → tiêu đề
// lớn → mô tả → nội dung → chân trang.
//
// Khung tự đổi sang nền tối Liquid Glass khi người dùng chọn phong cách đó,
// nên ba luồng xác thực không cần viết hai bản giao diện.
// ============================================================

export interface AuthScaffoldProps {
  /** Tiêu đề lớn, cho phép xuống dòng bằng \n. */
  heading: string;
  subtitle?: string;
  children: React.ReactNode;
  footer?: React.ReactNode;
  onBack?: () => void;
  /** Hiện logo ở đầu màn (chỉ dùng cho màn đăng nhập). */
  showLogo?: boolean;
  /** Thanh tiến trình các bước (đăng ký nhiều bước). */
  progress?: { current: number; total: number; label?: string };
  /** Khối tự do nằm giữa phần đầu và nội dung (huy hiệu, thẻ giới thiệu…). */
  hero?: React.ReactNode;
}

export function AuthScaffold({
  heading,
  subtitle,
  children,
  footer,
  onBack,
  showLogo = false,
  progress,
  hero,
}: AuthScaffoldProps) {
  const insets = useSafeAreaInsets();
  const { isGlass } = useTheme();

  return (
    <View className={['flex-1', isGlass ? 'bg-glass-deep' : 'bg-ios-bg'].join(' ')}>
      <StatusBar style={isGlass ? 'light' : 'dark'} />
      {isGlass && <GlassBackground />}

      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        className="flex-1"
      >
        <ScrollView
          contentContainerStyle={{
            flexGrow: 1,
            paddingTop: insets.top + 16,
            paddingBottom: insets.bottom + 24,
          }}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <View className="flex-1 px-6">
            <View className="min-h-[44px] flex-row items-center justify-between">
              {onBack ? (
                <Pressable
                  onPress={onBack}
                  hitSlop={12}
                  className={[
                    '-ml-1 h-10 w-10 items-center justify-center rounded-full active:opacity-50',
                    isGlass ? 'border-[0.5px] border-white/25 bg-white/10' : 'bg-black/[0.05]',
                  ].join(' ')}
                >
                  <ChevronLeftIcon size={21} color={isGlass ? '#ffffff' : IOS_COLORS.label} />
                </Pressable>
              ) : showLogo ? (
                <LogoMark size={64} />
              ) : (
                <View />
              )}

              {!!progress && <StepProgress {...progress} />}
            </View>

            <Appear index={0}>
              <Text
                className={[
                  'mt-6 text-[34px] font-bold leading-[38px] tracking-tighter',
                  isGlass ? 'text-white' : 'text-ios-label',
                ].join(' ')}
              >
                {heading}
              </Text>

              {!!subtitle && (
                <Text
                  className={[
                    'mt-[10px] text-[15px] leading-[22px]',
                    isGlass ? 'text-white/65' : 'text-ios-secondary',
                  ].join(' ')}
                >
                  {subtitle}
                </Text>
              )}
            </Appear>

            {!!hero && <Appear index={1}>{hero}</Appear>}

            <Appear index={2} className="mt-7">
              {children}
            </Appear>

            <View className="flex-1" />

            {!!footer && (
              <Appear index={3} className="mt-8">
                {footer}
              </Appear>
            )}
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}

/** Dãy vạch tiến trình + nhãn "Bước 2/4". */
export function StepProgress({
  current,
  total,
  label,
}: {
  current: number;
  total: number;
  label?: string;
}) {
  const { isGlass } = useTheme();

  return (
    <View className="items-end">
      {!!label && (
        <Text
          className={[
            'mb-[6px] text-[12px] font-semibold tracking-tight',
            isGlass ? 'text-white/60' : 'text-ios-secondary',
          ].join(' ')}
        >
          {label}
        </Text>
      )}
      <View className="flex-row gap-[5px]">
        {Array.from({ length: total }).map((_, index) => (
          <View
            key={index}
            className={[
              'h-[4px] rounded-full',
              index < current
                ? isGlass
                  ? 'w-[22px] bg-primary-light'
                  : 'w-[22px] bg-primary'
                : isGlass
                  ? 'w-[12px] bg-white/25'
                  : 'w-[12px] bg-ios-quaternary',
            ].join(' ')}
          />
        ))}
      </View>
    </View>
  );
}

/** Dòng chú thích ở chân màn xác thực (điều khoản, liên kết phụ). */
export function AuthFooterNote({ children }: { children: React.ReactNode }) {
  const { isGlass } = useTheme();
  return (
    <Text
      className={[
        'text-center text-[12px] leading-[18px]',
        isGlass ? 'text-white/50' : 'text-ios-secondary',
      ].join(' ')}
    >
      {children}
    </Text>
  );
}
