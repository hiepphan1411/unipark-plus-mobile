import React from 'react';
import { Pressable, Text, View } from 'react-native';
import { useTheme } from '../../core/config/theme';
import { CheckIcon } from './icons';

// ============================================================
// Thẻ lựa chọn có trạng thái "đang chọn" – dùng cho danh sách tài
// khoản khi quên mật khẩu, chọn gói tháng, chọn mệnh giá nạp ví.
// ============================================================

export function OptionCard({
  title,
  subtitle,
  caption,
  leading,
  trailing,
  selected = false,
  onPress,
  className = '',
}: {
  title: string;
  subtitle?: string;
  caption?: string;
  leading?: React.ReactNode;
  trailing?: React.ReactNode;
  selected?: boolean;
  onPress?: () => void;
  className?: string;
}) {
  const { palette } = useTheme();

  return (
    <Pressable
      onPress={onPress}
      className={[
        'flex-row items-center gap-3 rounded-[14px] bg-ios-card p-4 active:opacity-80',
        selected ? 'border-2 border-primary' : 'border border-black/[0.06]',
        className,
      ].join(' ')}
    >
      {leading}

      <View className="min-w-0 flex-1">
        <Text className="text-[16px] font-semibold tracking-tight text-ios-label">{title}</Text>
        {!!subtitle && (
          <Text className="mt-[2px] text-[13.5px] text-ios-secondary">{subtitle}</Text>
        )}
        {!!caption && (
          <Text className="mt-[6px] text-[12.5px] leading-[17px] text-ios-secondary">
            {caption}
          </Text>
        )}
      </View>

      {trailing ??
        (selected ? (
          <View className="h-[22px] w-[22px] items-center justify-center rounded-full bg-primary">
            <CheckIcon size={13} color={palette.onPrimary} strokeWidth={3} />
          </View>
        ) : (
          <View className="h-[22px] w-[22px] rounded-full border-[1.5px] border-ios-quaternary" />
        ))}
    </Pressable>
  );
}

/** Thẻ giới thiệu gói dịch vụ: tiêu đề, giá, mô tả và nút hành động. */
export function OfferCard({
  title,
  price,
  description,
  icon,
  action,
  highlighted = false,
}: {
  title: string;
  price?: string;
  description: string;
  icon?: React.ReactNode;
  action?: React.ReactNode;
  highlighted?: boolean;
}) {
  return (
    <View
      className={[
        'rounded-[18px] p-4',
        highlighted ? 'border-2 border-primary bg-primary/[0.06]' : 'bg-ios-card',
      ].join(' ')}
    >
      <View className="flex-row items-center gap-[10px]">
        {!!icon && (
          <View className="h-[38px] w-[38px] items-center justify-center rounded-[11px] bg-primary">
            {icon}
          </View>
        )}
        <View className="min-w-0 flex-1">
          <Text className="text-[16px] font-semibold tracking-tight text-ios-label">{title}</Text>
          {!!price && (
            <Text className="mt-[1px] text-[14px] font-bold text-primary">{price}</Text>
          )}
        </View>
      </View>

      <Text className="mt-[10px] text-[13.5px] leading-[19px] text-ios-secondary">
        {description}
      </Text>

      {!!action && <View className="mt-[14px]">{action}</View>}
    </View>
  );
}
