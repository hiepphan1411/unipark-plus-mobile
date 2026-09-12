import React from 'react';
import { Pressable, Switch, Text, View } from 'react-native';
import { IOS_COLORS, useTheme } from '../../core/config/theme';
import { CheckIcon, ChevronRightIcon } from './icons';

// ============================================================
// Bộ primitive cho danh sách nhóm kiểu iOS (grouped inset list).
// Dùng chung cho Trang chủ bản HIG, Cài đặt và các màn nội dung.
// ============================================================

export function Group({
  children,
  className = '',
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <View className={['overflow-hidden rounded-[14px] bg-ios-card', className].join(' ')}>
      {children}
    </View>
  );
}

export function Separator({ inset = 16 }: { inset?: number }) {
  return <View style={{ marginLeft: inset }} className="h-[0.5px] bg-ios-separator" />;
}

/** Nhãn chữ nhỏ in hoa phía trên một nhóm. */
export function GroupTitle({ children }: { children: React.ReactNode }) {
  return (
    <Text className="mx-1 mb-[7px] mt-[26px] text-[13px] font-medium uppercase tracking-tight text-ios-secondary">
      {children}
    </Text>
  );
}

/** Tiêu đề mục cỡ lớn, có thể kèm hành động bên phải. */
export function SectionTitle({
  title,
  right,
}: {
  title: string;
  right?: React.ReactNode;
}) {
  return (
    <View className="mx-1 mb-[7px] mt-[26px] flex-row items-baseline justify-between">
      <Text className="text-[20px] font-bold tracking-tight text-ios-label">{title}</Text>
      {right}
    </View>
  );
}

export interface ListRowProps {
  title: string;
  subtitle?: string;
  /** Màu nền của ô icon vuông bên trái. */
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
  rightSlot?: React.ReactNode;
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
  rightSlot,
}: ListRowProps) {
  const { palette } = useTheme();
  const hasSwitch = switchValue !== undefined;
  const interactive = !!onPress && !hasSwitch;

  const body = (
    <View className="flex-row items-center gap-3 px-4 py-3">
      {!!icon && (
        <View
          style={tint ? { backgroundColor: tint } : undefined}
          className="h-[30px] w-[30px] items-center justify-center rounded-[8px]"
        >
          {icon}
        </View>
      )}

      <View className="min-w-0 flex-1">
        <Text
          className={[
            'text-[16px] tracking-tight',
            subtitle ? 'font-semibold' : 'font-normal',
            destructive ? 'text-ios-red' : 'text-ios-label',
          ].join(' ')}
        >
          {title}
        </Text>
        {!!subtitle && (
          <Text className="mt-[1px] text-[13px] leading-[17px] text-ios-secondary">
            {subtitle}
          </Text>
        )}
      </View>

      {!!value && <Text className="text-[15px] text-ios-secondary">{value}</Text>}
      {rightSlot}

      {hasSwitch ? (
        <Switch
          value={switchValue}
          onValueChange={onSwitchChange}
          trackColor={{ false: IOS_COLORS.quaternary, true: palette.primary }}
          thumbColor="#ffffff"
        />
      ) : selected ? (
        <CheckIcon size={17} color={palette.primary} strokeWidth={2.6} />
      ) : (
        interactive && showChevron && <ChevronRightIcon />
      )}
    </View>
  );

  return (
    <>
      {interactive ? (
        <Pressable onPress={onPress} className="active:bg-black/[0.04]">
          {body}
        </Pressable>
      ) : (
        body
      )}
      {!last && <Separator inset={icon ? 58 : 16} />}
    </>
  );
}

/** Cột số liệu nhỏ (điểm uy tín, số lượt…). */
export function Metric({
  value,
  label,
  tone = 'default',
}: {
  value: string | number;
  label: string;
  tone?: 'default' | 'warning' | 'primary';
}) {
  const toneClass =
    tone === 'warning'
      ? 'text-ios-orange'
      : tone === 'primary'
        ? 'text-primary'
        : 'text-ios-label';

  return (
    <View className="flex-1 items-center">
      <Text className={['text-[20px] font-semibold tracking-tight', toneClass].join(' ')}>
        {value}
      </Text>
      <Text className="mt-[2px] text-[11.5px] font-medium text-ios-secondary">{label}</Text>
    </View>
  );
}

export function VerticalDivider({ className = '' }: { className?: string }) {
  return <View className={['w-[0.5px] bg-ios-separator', className].join(' ')} />;
}

/** Thanh tiến trình sức chứa của một khu gửi xe. */
export function ZoneBar({
  name,
  used,
  total,
  warm = false,
  last = false,
  onDark = false,
}: {
  name: string;
  used: number;
  total: number;
  warm?: boolean;
  last?: boolean;
  onDark?: boolean;
}) {
  const percent = total > 0 ? Math.min(100, Math.round((used / total) * 100)) : 0;

  return (
    <>
      <View className={onDark ? '' : 'px-4 py-[13px]'}>
        <View className="flex-row items-baseline justify-between">
          <Text
            className={[
              'text-[16px] font-semibold tracking-tight',
              onDark ? 'text-white' : 'text-ios-label',
            ].join(' ')}
          >
            {name}
          </Text>
          <Text
            className={[
              'text-[13.5px] font-semibold',
              warm ? 'text-ios-orange' : 'text-ios-green',
            ].join(' ')}
          >
            {used} / {total}
          </Text>
        </View>
        <View
          className={[
            'mt-2 h-[6px] overflow-hidden rounded-full',
            onDark ? 'bg-white/15' : 'bg-black/10',
          ].join(' ')}
        >
          <View
            style={{ width: `${percent}%` }}
            className={['h-full rounded-full', warm ? 'bg-ios-orange' : 'bg-ios-green'].join(' ')}
          />
        </View>
      </View>
      {!last && !onDark && <Separator />}
    </>
  );
}
