import React from 'react';
import { View } from 'react-native';
import { useTheme } from '../../core/config/theme';
import { CheckIcon } from './icons';
import { PressableScale } from './motion';
import { SkeletonText } from './Skeleton';
import { Text } from './Text';

// ============================================================
// Thẻ lựa chọn có trạng thái "đang chọn" – dùng cho danh sách tài
// khoản khi quên mật khẩu, chọn phương thức thanh toán, cách thêm xe.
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
  isLoading = false,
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
  /** Dòng phụ phụ thuộc dữ liệu đang tải (số dư…): giữ chỗ thay vì hiện số tạm. */
  isLoading?: boolean;
}) {
  const { palette } = useTheme();

  return (
    <PressableScale
      onPress={onPress}
      disabled={disabled}
      scaleTo={0.98}
      className={[
        'flex-row items-center gap-3 rounded-[22px] bg-ios-card p-4',
        selected ? 'border-2 border-primary' : 'border-2 border-transparent',
        disabled ? 'opacity-45' : '',
        className,
      ].join(' ')}
    >
      {leading}

      <View className="min-w-0 flex-1">
        <Text
          numberOfLines={1}
          className="text-[16.5px] font-semibold tracking-tight text-ios-label"
        >
          {title}
        </Text>
        {isLoading ? (
          <SkeletonText size={13.5} lineHeight={18} width="75%" className="mt-[2px]" />
        ) : (
          !!subtitle && (
            <Text numberOfLines={2} className="mt-[2px] text-[13.5px] leading-[18px] text-ios-secondary">
              {subtitle}
            </Text>
          )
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
    </PressableScale>
  );
}

/** Thẻ giới thiệu gói dịch vụ: tiêu đề, giá, mô tả và nút hành động. */
export function OfferCard({
  title,
  price,
  description,
  action,
  tag,
  isLoading = false,
}: {
  title: string;
  price?: string;
  description: string;
  action?: React.ReactNode;
  /** Nhãn nhỏ góc phải, vd "Phổ biến". */
  tag?: string;
  /** Tên và giá gói còn đang tải: giữ chỗ thay vì hiện tên/giá mặc định rồi mới đổi. */
  isLoading?: boolean;
}) {
  return (
    <View className="rounded-[24px] bg-ios-card p-4">
      <View className="flex-row items-start gap-3">
        <View className="min-w-0 flex-1">
          {isLoading ? (
            <>
              <SkeletonText size={17} width="65%" />
              {!!price && <SkeletonText size={15} width="45%" className="mt-[2px]" />}
            </>
          ) : (
            <>
              <Text className="text-[17px] font-semibold tracking-tight text-ios-label">
                {title}
              </Text>
              {!!price && (
                <Text className="mt-[2px] text-[15px] font-semibold text-primary">{price}</Text>
              )}
            </>
          )}
        </View>
        {!!tag && (
          <View className="rounded-full bg-primary/[0.12] px-[9px] py-[3px]">
            <Text className="text-[12px] font-semibold text-primary">{tag}</Text>
          </View>
        )}
      </View>

      <Text className="mt-[8px] text-[14px] leading-[19px] text-ios-secondary">{description}</Text>

      {!!action && <View className="mt-[14px]">{action}</View>}
    </View>
  );
}
