import React from 'react';
import { Text, View } from 'react-native';

// ============================================================
// Nhãn trạng thái nhỏ. Dùng `onDark` khi đặt trên nền kính tối.
// ============================================================

export type BadgeTone = 'primary' | 'success' | 'warning' | 'danger' | 'info' | 'neutral';

const TONE_CLASS: Record<BadgeTone, string> = {
  primary: 'bg-primary/12',
  success: 'bg-ios-green/15',
  warning: 'bg-ios-orange/15',
  danger: 'bg-ios-red/15',
  info: 'bg-ios-blue/15',
  neutral: 'bg-ios-fill',
};

const TONE_TEXT_CLASS: Record<BadgeTone, string> = {
  primary: 'text-primary',
  success: 'text-ios-green',
  warning: 'text-ios-orange',
  danger: 'text-ios-red',
  info: 'text-ios-blue',
  neutral: 'text-ios-secondary',
};

export function Badge({
  label,
  tone = 'primary',
  onDark = false,
}: {
  label: string;
  tone?: BadgeTone;
  onDark?: boolean;
}) {
  return (
    <View
      className={[
        'self-start rounded-[8px] px-[9px] py-[3px]',
        onDark ? 'border-[0.5px] border-white/25 bg-white/[0.14]' : TONE_CLASS[tone],
      ].join(' ')}
    >
      <Text
        className={[
          'text-[11px] font-bold tracking-tight',
          onDark ? 'text-white/85' : TONE_TEXT_CLASS[tone],
        ].join(' ')}
      >
        {label}
      </Text>
    </View>
  );
}

/** Chấm tròn + nhãn, dùng cho trạng thái "Đang đỗ". */
export function StatusPill({
  label,
  tone = 'success',
  onDark = false,
}: {
  label: string;
  tone?: 'success' | 'warning' | 'danger';
  onDark?: boolean;
}) {
  const dotClass =
    tone === 'warning' ? 'bg-ios-orange' : tone === 'danger' ? 'bg-ios-red' : 'bg-ios-green';

  if (onDark) {
    return (
      <View className="flex-row items-center gap-[6px] rounded-[14px] border-[0.5px] border-white/25 bg-white/[0.12] px-[11px] py-[6px]">
        <View className={['h-[7px] w-[7px] rounded-full', dotClass].join(' ')} />
        <Text className="text-[11.5px] font-bold text-white">{label}</Text>
      </View>
    );
  }

  return (
    <View className="flex-row items-center gap-[5px]">
      <View className={['h-[7px] w-[7px] rounded-full', dotClass].join(' ')} />
      <Text className="text-[13px] font-medium text-ios-secondary">{label}</Text>
    </View>
  );
}
