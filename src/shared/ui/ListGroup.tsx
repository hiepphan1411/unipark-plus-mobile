import React from 'react';
import { Switch, View } from 'react-native';
import { useDisplaySizes, useTheme } from '../../core/config/theme';
import { useFeatureCardTheme } from './FeatureCard';
import { CheckIcon, ChevronRightIcon } from './icons';
import { PressableScale } from './motion';
import { SkeletonText } from './Skeleton';
import { Text } from './Text';

// ============================================================
// Bộ primitive cho danh sách nhóm kiểu iOS (grouped inset list).
//
// Bo góc lớn như iOS 26; màu thẻ, chữ, vạch kẻ đều đi theo chế độ sáng/tối.
// ============================================================

export function Group({
  children,
  className = '',
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <View className={['overflow-hidden rounded-[24px] bg-ios-card', className].join(' ')}>
      {children}
    </View>
  );
}

export function Separator({ inset = 16 }: { inset?: number }) {
  return <View style={{ marginLeft: inset }} className="h-[0.5px] bg-ios-separator" />;
}

/** Nhãn nhỏ phía trên một nhóm (viết thường, không in hoa giãn chữ). */
export function GroupTitle({ children }: { children: React.ReactNode }) {
  return (
    <Text className="mx-4 mb-[7px] mt-[26px] text-[13px] font-medium text-ios-secondary">
      {children}
    </Text>
  );
}

/** Tiêu đề mục cỡ lớn, có thể kèm mô tả phụ và hành động bên phải. */
export function SectionTitle({
  title,
  subtitle,
  right,
}: {
  title: string;
  subtitle?: string;
  right?: React.ReactNode;
}) {
  return (
    <View className="mx-1 mb-[10px] mt-[28px] flex-row items-end justify-between gap-3">
      <View className="min-w-0 flex-1">
        <Text className="text-[20px] font-bold tracking-tight text-ios-label">{title}</Text>
        {!!subtitle && (
          <Text className="mt-[2px] text-[13px] text-ios-secondary">{subtitle}</Text>
        )}
      </View>
      {right}
    </View>
  );
}

export interface ListRowProps {
  title: string;
  subtitle?: string;
  /**
   * Có tint: icon trắng trong ô vuông màu (kiểu Cài đặt của iOS).
   * Không tint: icon đứng trần, không khung.
   */
  tint?: string;
  icon?: React.ReactNode;
  /** Chữ xám bên phải (giá trị hiện tại). */
  value?: string;
  onPress?: () => void;
  /** Ẩn vạch ngăn phía dưới – dùng cho dòng cuối nhóm. */
  last?: boolean;
  showChevron?: boolean;
  /** Bật công tắc thay cho mũi tên. */
  switchValue?: boolean;
  onSwitchChange?: (value: boolean) => void;
  /** Hiện dấu tích ở bên phải (dòng đang được chọn). */
  selected?: boolean;
  destructive?: boolean;
  /** Chữ màu nhấn, canh giữa - dùng cho dòng hành động (Đăng xuất, Gia hạn…). */
  centered?: boolean;
  rightSlot?: React.ReactNode;
  disabled?: boolean;
}

export function ListRow({
  title,
  subtitle,
  tint,
  icon,
  value,
  onPress,
  last = false,
  showChevron = true,
  switchValue,
  onSwitchChange,
  selected,
  destructive = false,
  centered = false,
  rightSlot,
  disabled = false,
}: ListRowProps) {
  const { palette, ios } = useTheme();
  const { component } = useDisplaySizes();
  const hasSwitch = switchValue !== undefined;
  const interactive = !!onPress && !hasSwitch && !disabled;

  const body = (
    <View
      style={{ minHeight: Math.round(50 * component), paddingVertical: Math.round(11 * component) }}
      className="flex-row items-center gap-3 px-4"
    >
      {!!icon &&
        (tint ? (
          <View
            style={{ backgroundColor: tint }}
            className="h-[30px] w-[30px] items-center justify-center rounded-[8px]"
          >
            {icon}
          </View>
        ) : (
          <View className="w-[26px] items-center">{icon}</View>
        ))}

      <View className={['min-w-0 flex-1', centered ? 'items-center' : ''].join(' ')}>
        <Text
          numberOfLines={1}
          className={[
            'text-[16.5px] tracking-tight',
            subtitle ? 'font-medium' : 'font-normal',
            destructive ? 'text-ios-red' : centered ? 'text-primary' : 'text-ios-label',
            disabled ? 'opacity-40' : '',
          ].join(' ')}
        >
          {title}
        </Text>
        {!!subtitle && (
          <Text numberOfLines={2} className="mt-[2px] text-[13px] leading-[17px] text-ios-secondary">
            {subtitle}
          </Text>
        )}
      </View>

      {!!value && (
        <Text numberOfLines={1} className="max-w-[50%] text-[16px] text-ios-secondary">
          {value}
        </Text>
      )}
      {rightSlot}

      {hasSwitch ? (
        <Switch
          value={switchValue}
          onValueChange={onSwitchChange}
          trackColor={{ false: ios.quaternary, true: palette.primary }}
          thumbColor="#ffffff"
        />
      ) : selected ? (
        <CheckIcon size={17} color={palette.primary} strokeWidth={2.6} />
      ) : (
        interactive &&
        showChevron &&
        !centered && <ChevronRightIcon color={ios.tertiary} />
      )}
    </View>
  );

  const separatorInset = icon ? (tint ? 58 : 54) : 16;

  return (
    <>
      {interactive ? (
        <PressableScale
          onPress={onPress}
          scaleTo={0.99}
          dimTo={0.7}
          className="active:bg-ios-ink/[0.05]"
        >
          {body}
        </PressableScale>
      ) : (
        body
      )}
      {!last && <Separator inset={separatorInset} />}
    </>
  );
}

/** Cột số liệu nhỏ (điểm uy tín, số lượt…); chạm được nếu truyền onPress. */
export function Metric({
  value,
  label,
  tone = 'default',
  onPress,
  isLoading = false,
}: {
  value: string | number;
  label: string;
  tone?: 'default' | 'warning' | 'primary' | 'danger';
  onPress?: () => void;
  /** Số chưa tải xong: giữ chỗ con số, nhãn vẫn hiện để người dùng biết cột nào là gì. */
  isLoading?: boolean;
}) {
  // Nằm trong FeatureCard thì lấy màu chữ của kiểu thẻ, bỏ qua tone.
  const card = useFeatureCardTheme();
  const toneClass = card
    ? card.text
    : tone === 'warning'
      ? 'text-ios-orange'
      : tone === 'danger'
        ? 'text-ios-red'
        : tone === 'primary'
          ? 'text-primary'
          : 'text-ios-label';

  const body = (
    <View className="items-center px-1">
      {isLoading ? (
        <SkeletonText size={22} width={36} />
      ) : (
        <Text
          numberOfLines={1}
          adjustsFontSizeToFit
          className={['text-[22px] font-bold tracking-tight', toneClass].join(' ')}
        >
          {value}
        </Text>
      )}
      <Text
        numberOfLines={1}
        className={['mt-[2px] text-[12px]', card ? card.muted : 'text-ios-secondary'].join(' ')}
      >
        {label}
      </Text>
    </View>
  );

  if (!onPress) {
    return <View className="flex-1">{body}</View>;
  }
  return (
    <PressableScale grow onPress={onPress} scaleTo={0.95} dimTo={0.7}>
      {body}
    </PressableScale>
  );
}

export function VerticalDivider({ className = '' }: { className?: string }) {
  const card = useFeatureCardTheme();
  return (
    <View className={['w-[0.5px]', card ? card.divider : 'bg-ios-separator', className].join(' ')} />
  );
}

/** Thanh tiến trình sức chứa của một khu gửi xe. */
export function ZoneBar({
  name,
  freeLabel,
  used,
  total,
  warm = false,
  last = false,
}: {
  name: string;
  /** Chữ bên phải, vd "88 chỗ trống". */
  freeLabel: string;
  used: number;
  total: number;
  warm?: boolean;
  last?: boolean;
}) {
  const percent = total > 0 ? Math.min(100, Math.round((used / total) * 100)) : 0;

  return (
    <>
      <View className="px-4 py-[13px]">
        <View className="flex-row items-baseline justify-between">
          <Text
            numberOfLines={1}
            className="flex-1 text-[16px] tracking-tight text-ios-label"
          >
            {name}
          </Text>
          <Text
            className={[
              'ml-2 text-[13.5px] font-semibold',
              warm ? 'text-ios-orange' : 'text-ios-secondary',
            ].join(' ')}
          >
            {freeLabel}
          </Text>
        </View>
        <View className="mt-2 h-[6px] overflow-hidden rounded-full bg-ios-ink/[0.08]">
          <View
            style={{ width: `${percent}%` }}
            className={['h-full rounded-full', warm ? 'bg-ios-orange' : 'bg-ios-green'].join(' ')}
          />
        </View>
      </View>
      {!last && <Separator />}
    </>
  );
}
