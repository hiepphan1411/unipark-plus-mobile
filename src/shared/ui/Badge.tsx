import React from 'react';
import { Text, View } from 'react-native';
import { useTheme } from '../../core/config/theme';

// ============================================================
// Nhãn trạng thái nhỏ. Tự chuyển sang bản kính khi đang ở Liquid Glass,
// prop `onDark` chỉ dùng để ép thủ công (nhãn nằm trên ảnh/gradient tối).
// ============================================================

export type BadgeTone = 'primary' | 'success' | 'warning' | 'danger' | 'info' | 'neutral';

const TONE_CLASS: Record<BadgeTone, string> = {
  primary: 'bg-primary/[0.12]',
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

const DARK_TONE_TEXT_CLASS: Record<BadgeTone, string> = {
  primary: 'text-white',
  success: 'text-ios-green',
  warning: 'text-ios-yellow',
  danger: 'text-ios-red',
  info: 'text-white',
  neutral: 'text-white/80',
};

export function Badge({
  label,
  tone = 'primary',
  onDark,
}: {
  label: string;
  tone?: BadgeTone;
  onDark?: boolean;
}) {
  const { isGlass } = useTheme();
  const dark = onDark ?? isGlass;

  return (
    <View
      className={[
        'self-start rounded-[8px] px-[9px] py-[3px]',
        dark ? 'border-[0.5px] border-white/25 bg-white/[0.14]' : TONE_CLASS[tone],
      ].join(' ')}
    >
      <Text
        numberOfLines={1}
        className={[
          'text-[11px] font-bold tracking-tight',
          dark ? DARK_TONE_TEXT_CLASS[tone] : TONE_TEXT_CLASS[tone],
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
  onDark,
}: {
  label: string;
  tone?: 'success' | 'warning' | 'danger';
  onDark?: boolean;
}) {
  const { isGlass } = useTheme();
  const dark = onDark ?? isGlass;

  const dotClass =
    tone === 'warning' ? 'bg-ios-orange' : tone === 'danger' ? 'bg-ios-red' : 'bg-ios-green';

  if (dark) {
    return (
      <View className="flex-row items-center gap-[6px] rounded-[14px] border-[0.5px] border-white/25 bg-white/[0.12] px-[11px] py-[6px]">
        <View className={['h-[7px] w-[7px] rounded-full', dotClass].join(' ')} />
        <Text numberOfLines={1} className="text-[11.5px] font-bold text-white">
          {label}
        </Text>
      </View>
    );
  }

  return (
    <View className="flex-row items-center gap-[6px] rounded-[14px] bg-ios-fill px-[10px] py-[5px]">
      <View className={['h-[7px] w-[7px] rounded-full', dotClass].join(' ')} />
      <Text numberOfLines={1} className="text-[11.5px] font-bold text-ios-label">
        {label}
      </Text>
    </View>
  );
}
