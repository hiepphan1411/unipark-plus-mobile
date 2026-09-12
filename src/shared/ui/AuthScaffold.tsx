import React from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  Text,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { IOS_COLORS } from '../../core/config/theme';
import { ChevronLeftIcon } from './icons';
import { LogoMark } from './Logo';

// ============================================================
// Khung chung cho toàn bộ màn xác thực (đăng nhập, đăng ký, quên
// mật khẩu). Mọi màn dùng cùng một nhịp: logo/nút back → tiêu đề
// lớn → mô tả → nội dung → chân trang.
// Giữ khung ở một chỗ nên các màn không bao giờ lệch nhau.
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
}

export function AuthScaffold({
  heading,
  subtitle,
  children,
  footer,
  onBack,
  showLogo = false,
  progress,
}: AuthScaffoldProps) {
  const insets = useSafeAreaInsets();

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      className="flex-1 bg-ios-bg"
    >
      <ScrollView
        contentContainerStyle={{
          flexGrow: 1,
          paddingTop: insets.top + 20,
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
                className="-ml-2 h-10 w-10 items-center justify-center active:opacity-50"
              >
                <ChevronLeftIcon size={24} color={IOS_COLORS.label} />
              </Pressable>
            ) : showLogo ? (
              <LogoMark size={76} />
            ) : (
              <View />
            )}

            {!!progress && <StepProgress {...progress} />}
          </View>

          <Text className="mt-6 text-[34px] font-bold leading-[38px] tracking-tighter text-ios-label">
            {heading}
          </Text>

          {!!subtitle && (
            <Text className="mt-[10px] text-[15px] leading-[22px] text-ios-secondary">
              {subtitle}
            </Text>
          )}

          <View className="mt-7">{children}</View>

          <View className="flex-1" />

          {!!footer && <View className="mt-8">{footer}</View>}
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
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
  return (
    <View className="items-end">
      {!!label && (
        <Text className="mb-[6px] text-[12px] font-semibold tracking-tight text-ios-secondary">
          {label}
        </Text>
      )}
      <View className="flex-row gap-[5px]">
        {Array.from({ length: total }).map((_, index) => (
          <View
            key={index}
            className={[
              'h-[4px] rounded-full',
              index < current ? 'w-[22px] bg-primary' : 'w-[12px] bg-ios-quaternary',
            ].join(' ')}
          />
        ))}
      </View>
    </View>
  );
}

/** Dòng chú thích ở chân màn xác thực (điều khoản, liên kết phụ). */
export function AuthFooterNote({ children }: { children: React.ReactNode }) {
  return (
    <Text className="text-center text-[12px] leading-[18px] text-ios-secondary">{children}</Text>
  );
}
