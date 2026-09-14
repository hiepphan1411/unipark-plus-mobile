import React from 'react';
import { Text, View } from 'react-native';
import { useTheme } from '../../core/config/theme';
import { CheckIcon } from './icons';
import { PressableScale } from './motion';

// ============================================================
// Thẻ lựa chọn có trạng thái "đang chọn" – dùng cho danh sách tài
// khoản khi quên mật khẩu, chọn phương thức thanh toán, chọn gói tháng.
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
  disabled = false,
}: {
  title: string;
  subtitle?: string;
  caption?: string;
  leading?: React.ReactNode;
  trailing?: React.ReactNode;
  selected?: boolean;
  onPress?: () => void;
  className?: string;
  disabled?: boolean;
}) {
  const { palette, isGlass } = useTheme();

  return (
    <PressableScale
      onPress={onPress}
      disabled={disabled}
      scaleTo={0.98}
      className={[
        'flex-row items-center gap-3 rounded-[18px] p-4',
        isGlass
          ? selected
            ? 'border-2 border-white/70 bg-white/[0.18]'
            : 'border-[0.5px] border-white/20 bg-white/[0.10]'
          : selected
            ? 'border-2 border-primary bg-primary/[0.05]'
            : 'border border-black/[0.06] bg-ios-card',
        disabled ? 'opacity-45' : '',
        className,
      ].join(' ')}
    >
      {leading}

      <View className="min-w-0 flex-1">
        <Text
          numberOfLines={1}
          className={[
            'text-[16px] font-semibold tracking-tight',
            isGlass ? 'text-white' : 'text-ios-label',
          ].join(' ')}
        >
          {title}
        </Text>
        {!!subtitle && (
          <Text
            numberOfLines={1}
            className={[
              'mt-[2px] text-[13.5px]',
              isGlass ? 'text-white/60' : 'text-ios-secondary',
            ].join(' ')}
          >
            {subtitle}
          </Text>
        )}
        {!!caption && (
          <Text
            className={[
              'mt-[6px] text-[12.5px] leading-[17px]',
              isGlass ? 'text-white/50' : 'text-ios-secondary',
            ].join(' ')}
          >
            {caption}
          </Text>
        )}
      </View>

      {trailing ??
        (selected ? (
          <View
            className={[
              'h-[22px] w-[22px] items-center justify-center rounded-full',
              isGlass ? 'bg-white' : 'bg-primary',
            ].join(' ')}
          >
            <CheckIcon
              size={13}
              color={isGlass ? palette.glassDeep : palette.onPrimary}
              strokeWidth={3}
            />
          </View>
        ) : (
          <View
            className={[
              'h-[22px] w-[22px] rounded-full border-[1.5px]',
              isGlass ? 'border-white/35' : 'border-ios-quaternary',
            ].join(' ')}
          />
        ))}
    </PressableScale>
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
  const { isGlass } = useTheme();

  return (
    <View
      className={[
        'rounded-[20px] p-4',
        isGlass
          ? highlighted
            ? 'border-2 border-white/60 bg-white/[0.16]'
            : 'border-[0.5px] border-white/20 bg-white/[0.10]'
          : highlighted
            ? 'border-2 border-primary bg-primary/[0.06]'
            : 'bg-ios-card',
      ].join(' ')}
    >
      <View className="flex-row items-center gap-[10px]">
        {!!icon && (
          <View
            className={[
              'h-[38px] w-[38px] items-center justify-center rounded-[12px]',
              isGlass ? 'border-[0.5px] border-white/30 bg-white/20' : 'bg-primary',
            ].join(' ')}
          >
            {icon}
          </View>
        )}
        <View className="min-w-0 flex-1">
          <Text
            className={[
              'text-[16px] font-semibold tracking-tight',
              isGlass ? 'text-white' : 'text-ios-label',
            ].join(' ')}
          >
            {title}
          </Text>
          {!!price && (
            <Text
              className={[
                'mt-[1px] text-[14px] font-bold',
                isGlass ? 'text-primary-light' : 'text-primary',
              ].join(' ')}
            >
              {price}
            </Text>
          )}
        </View>
      </View>

      <Text
        className={[
          'mt-[10px] text-[13.5px] leading-[19px]',
          isGlass ? 'text-white/60' : 'text-ios-secondary',
        ].join(' ')}
      >
        {description}
      </Text>

      {!!action && <View className="mt-[14px]">{action}</View>}
    </View>
  );
}
