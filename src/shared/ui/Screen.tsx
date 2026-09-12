import React from 'react';
import { Pressable, Text, View } from 'react-native';
import { BlurView } from './blur';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { IOS_COLORS } from '../../core/config/theme';
import { ChevronLeftIcon } from './icons';

// ============================================================
// Khung màn hình & thanh tiêu đề dùng chung.
// ScreenContainer lo phần nền; header lo tiêu đề lớn kiểu iOS.
// ============================================================

export function ScreenContainer({
  children,
  className = '',
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return <View className={['flex-1 bg-ios-bg', className].join(' ')}>{children}</View>;
}

/**
 * Tiêu đề lớn kiểu iOS, dính ở đầu ScrollView (stickyHeaderIndices={[0]}).
 * `eyebrow` là dòng chữ nhỏ phía trên (ngày tháng), `right` là cụm nút bên phải.
 */
export function LargeTitleHeader({
  title,
  eyebrow,
  right,
  onDark = false,
}: {
  title: string;
  eyebrow?: string;
  right?: React.ReactNode;
  onDark?: boolean;
}) {
  const insets = useSafeAreaInsets();

  return (
    <BlurView
      intensity={onDark ? 24 : 30}
      tint={onDark ? 'dark' : 'light'}
      style={{ paddingTop: insets.top + 8 }}
      className={['z-30 px-5 pb-2', onDark ? '' : 'bg-ios-bg/80'].join(' ')}
    >
      <View className="h-[22px] flex-row items-center justify-between">
        {!!eyebrow && (
          <Text
            className={[
              'text-[13px] font-semibold tracking-tight',
              onDark ? 'text-white/60' : 'text-ios-secondary',
            ].join(' ')}
          >
            {eyebrow}
          </Text>
        )}
        <View className="flex-row items-center gap-4">{right}</View>
      </View>
      <Text
        className={[
          'mt-[2px] pb-[6px] text-[34px] font-bold leading-[38px] tracking-tighter',
          onDark ? 'text-white' : 'text-ios-label',
        ].join(' ')}
      >
        {title}
      </Text>
    </BlurView>
  );
}

/** Thanh tiêu đề có nút quay lại, dùng cho màn con (Cài đặt, Xe của tôi…). */
export function NavigationHeader({
  title,
  onBack,
  right,
  subtitle,
}: {
  title: string;
  onBack?: () => void;
  right?: React.ReactNode;
  subtitle?: string;
}) {
  const insets = useSafeAreaInsets();

  return (
    <View
      style={{ paddingTop: insets.top + 6 }}
      className="border-b-[0.5px] border-ios-separator bg-ios-bg px-4 pb-3"
    >
      <View className="min-h-[36px] flex-row items-center gap-2">
        {!!onBack && (
          <Pressable
            onPress={onBack}
            hitSlop={12}
            className="-ml-1 h-9 w-9 items-center justify-center active:opacity-50"
          >
            <ChevronLeftIcon size={22} color={IOS_COLORS.label} />
          </Pressable>
        )}
        <View className="min-w-0 flex-1">
          <Text className="text-[20px] font-bold tracking-tight text-ios-label">{title}</Text>
          {!!subtitle && (
            <Text className="mt-[1px] text-[12.5px] text-ios-secondary">{subtitle}</Text>
          )}
        </View>
        {right}
      </View>
    </View>
  );
}

/** Nút tròn nhỏ trên header (chuông thông báo, cài đặt…). */
export function HeaderIconButton({
  children,
  onPress,
  badge = false,
  onDark = false,
}: {
  children: React.ReactNode;
  onPress?: () => void;
  badge?: boolean;
  onDark?: boolean;
}) {
  return (
    <Pressable onPress={onPress} hitSlop={8} className="active:opacity-60">
      {children}
      {badge && (
        <View
          className={[
            'absolute -right-[1px] -top-[1px] h-2 w-2 rounded-full border-[1.5px] bg-ios-red',
            onDark ? 'border-glass-deep' : 'border-ios-bg',
          ].join(' ')}
        />
      )}
    </Pressable>
  );
}

/** Khối rỗng khi danh sách chưa có dữ liệu. */
export function EmptyState({
  icon,
  title,
  description,
  action,
  onDark = false,
}: {
  icon?: React.ReactNode;
  title: string;
  description?: string;
  action?: React.ReactNode;
  onDark?: boolean;
}) {
  return (
    <View className="items-center px-8 py-12">
      {!!icon && (
        <View
          className={[
            'mb-4 h-14 w-14 items-center justify-center rounded-full',
            onDark ? 'bg-white/10' : 'bg-primary/10',
          ].join(' ')}
        >
          {icon}
        </View>
      )}
      <Text
        className={[
          'text-center text-[17px] font-semibold tracking-tight',
          onDark ? 'text-white' : 'text-ios-label',
        ].join(' ')}
      >
        {title}
      </Text>
      {!!description && (
        <Text
          className={[
            'mt-[6px] text-center text-[14px] leading-[19px]',
            onDark ? 'text-white/60' : 'text-ios-secondary',
          ].join(' ')}
        >
          {description}
        </Text>
      )}
      {!!action && <View className="mt-5 w-full">{action}</View>}
    </View>
  );
}
