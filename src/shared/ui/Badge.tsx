import React from 'react';
import { View } from 'react-native';
import { Text } from './Text';

// ============================================================
// Nhãn trạng thái nhỏ: nền nhạt cùng tông, chữ thường (không in hoa giãn chữ).
// Chỉ dùng khi trạng thái thật sự cần nổi bật - trạng thái "bình thường" thì để trống.
// ============================================================

export type BadgeTone = 'primary' | 'success' | 'warning' | 'danger' | 'info' | 'neutral';

const TONE_CLASS: Record<BadgeTone, string> = {
  primary: 'bg-primary/[0.12]',
  success: 'bg-ios-green/15',
  warning: 'bg-ios-orange/15',
  danger: 'bg-ios-red/[0.12]',
  info: 'bg-ios-blue/[0.12]',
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

export function Badge({ label, tone = 'primary' }: { label: string; tone?: BadgeTone }) {
  return (
    <View className={['self-start rounded-full px-[9px] py-[3px]', TONE_CLASS[tone]].join(' ')}>
      <Text
        numberOfLines={1}
        className={['text-[12px] font-semibold', TONE_TEXT_CLASS[tone]].join(' ')}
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
}: {
  label: string;
  tone?: 'success' | 'warning' | 'danger';
}) {
  const dotClass =
    tone === 'warning' ? 'bg-ios-orange' : tone === 'danger' ? 'bg-ios-red' : 'bg-ios-green';

  return (
    <View className="flex-row items-center gap-[6px] rounded-full bg-ios-fill px-[10px] py-[5px]">
      <View className={['h-[7px] w-[7px] rounded-full', dotClass].join(' ')} />
      <Text numberOfLines={1} className="text-[12px] font-semibold text-ios-label">
        {label}
      </Text>
    </View>
  );
}
