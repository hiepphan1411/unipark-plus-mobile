import React from 'react';
import { Switch, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { IOS_COLORS, useTheme } from '../../core/config/theme';
import { BlurView } from './blur';
import { CheckIcon, ChevronRightIcon } from './icons';
import { PressableScale } from './motion';

// ============================================================
// Bộ primitive cho danh sách nhóm kiểu iOS (grouped inset list).
//
// Mỗi component tự đọc phong cách đang bật: ở HIG là thẻ trắng bo góc,
// ở Liquid Glass là thẻ kính mờ trên nền tối. Nhờ vậy màn hình chỉ viết
// một lần mà đúng ở cả hai chế độ.
// ============================================================

export function Group({
  children,
  className = '',
  /** Ép dùng thẻ sáng ngay cả khi đang ở Liquid Glass (bảng trượt nền sáng). */
  forceLight = false,
}: {
  children: React.ReactNode;
  className?: string;
  forceLight?: boolean;
}) {
  const { isGlass } = useTheme();

  if (!isGlass || forceLight) {
    return (
      <View className={['overflow-hidden rounded-[16px] bg-ios-card', className].join(' ')}>
        {children}
      </View>
    );
  }

  return (
    <View
      className={[
        'overflow-hidden rounded-[22px] border-[0.5px] border-white/25',
        className,
      ].join(' ')}
    >
      <BlurView intensity={26} tint="light" className="w-full">
        <LinearGradient
          colors={['rgba(255,255,255,0.20)', 'rgba(255,255,255,0.06)']}
          start={{ x: 0.1, y: 0 }}
          end={{ x: 0.9, y: 1 }}
        >
          <View pointerEvents="none" className="absolute left-0 right-0 top-0 h-[1px] bg-white/40" />
          {children}
        </LinearGradient>
      </BlurView>
    </View>
  );
}

export function Separator({ inset = 16 }: { inset?: number }) {
  const { isGlass } = useTheme();
  return (
    <View
      style={{ marginLeft: inset }}
      className={['h-[0.5px]', isGlass ? 'bg-white/15' : 'bg-ios-separator'].join(' ')}
    />
  );
}

/** Nhãn chữ nhỏ in hoa phía trên một nhóm. */
export function GroupTitle({ children }: { children: React.ReactNode }) {
  const { isGlass } = useTheme();
  return (
    <Text
      className={[
        'mx-1 mb-[8px] mt-[26px] text-[12.5px] font-semibold uppercase tracking-[0.6px]',
        isGlass ? 'text-white/50' : 'text-ios-secondary',
      ].join(' ')}
    >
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
  const { isGlass } = useTheme();

  return (
    <View className="mx-1 mb-[10px] mt-[26px] flex-row items-center justify-between gap-3">
      <View className="min-w-0 flex-1">
        <Text
          className={[
            'text-[20px] font-bold tracking-tight',
            isGlass ? 'text-white' : 'text-ios-label',
          ].join(' ')}
        >
          {title}
        </Text>
        {!!subtitle && (
          <Text
            className={[
              'mt-[2px] text-[12.5px] font-medium',
              isGlass ? 'text-white/55' : 'text-ios-secondary',
            ].join(' ')}
          >
            {subtitle}
          </Text>
        )}
      </View>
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
  rightSlot,
  disabled = false,
}: ListRowProps) {
  const { palette, isGlass } = useTheme();
  const hasSwitch = switchValue !== undefined;
  const interactive = !!onPress && !hasSwitch && !disabled;

  const body = (
    <View className="flex-row items-center gap-3 px-4 py-[13px]">
      {!!icon && (
        <View
          style={tint ? { backgroundColor: tint } : undefined}
          className={[
            'h-[30px] w-[30px] items-center justify-center rounded-[9px]',
            tint ? '' : isGlass ? 'bg-white/15' : 'bg-ios-fill',
          ].join(' ')}
        >
          {icon}
        </View>
      )}

      <View className="min-w-0 flex-1">
        <Text
          numberOfLines={1}
          className={[
            'text-[16px] tracking-tight',
            subtitle ? 'font-semibold' : 'font-normal',
            destructive
              ? 'text-ios-red'
              : isGlass
                ? 'text-white'
                : 'text-ios-label',
            disabled ? 'opacity-45' : '',
          ].join(' ')}
        >
          {title}
        </Text>
        {!!subtitle && (
          <Text
            numberOfLines={2}
            className={[
              'mt-[1px] text-[12.5px] leading-[17px]',
              isGlass ? 'text-white/55' : 'text-ios-secondary',
            ].join(' ')}
          >
            {subtitle}
          </Text>
        )}
      </View>

      {!!value && (
        <Text
          numberOfLines={1}
          className={[
            'max-w-[45%] text-[15px]',
            isGlass ? 'text-white/60' : 'text-ios-secondary',
          ].join(' ')}
        >
          {value}
        </Text>
      )}
      {rightSlot}

      {hasSwitch ? (
        <Switch
          value={switchValue}
          onValueChange={onSwitchChange}
          trackColor={{
            false: isGlass ? 'rgba(255,255,255,0.22)' : IOS_COLORS.quaternary,
            true: palette.primary,
          }}
          thumbColor="#ffffff"
        />
      ) : selected ? (
        <CheckIcon
          size={17}
          color={isGlass ? palette.primaryLight : palette.primary}
          strokeWidth={2.6}
        />
      ) : (
        interactive &&
        showChevron && (
          <ChevronRightIcon color={isGlass ? 'rgba(255,255,255,0.4)' : IOS_COLORS.tertiary} />
        )
      )}
    </View>
  );

  return (
    <>
      {interactive ? (
        <PressableScale
          onPress={onPress}
          scaleTo={0.99}
          dimTo={0.75}
          className={isGlass ? 'active:bg-white/10' : 'active:bg-black/[0.04]'}
        >
          {body}
        </PressableScale>
      ) : (
        body
      )}
      {!last && <Separator inset={icon ? 57 : 16} />}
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
  const { isGlass } = useTheme();

  const toneClass =
    tone === 'warning'
      ? isGlass
        ? 'text-ios-yellow'
        : 'text-ios-orange'
      : tone === 'primary'
        ? isGlass
          ? 'text-primary-light'
          : 'text-primary'
        : isGlass
          ? 'text-white'
          : 'text-ios-label';

  return (
    <View className="flex-1 items-center">
      <Text className={['text-[21px] font-bold tracking-tight', toneClass].join(' ')}>
        {value}
      </Text>
      <Text
        numberOfLines={1}
        className={[
          'mt-[3px] text-[11.5px] font-medium',
          isGlass ? 'text-white/55' : 'text-ios-secondary',
        ].join(' ')}
      >
        {label}
      </Text>
    </View>
  );
}

export function VerticalDivider({ className = '' }: { className?: string }) {
  const { isGlass } = useTheme();
  return (
    <View
      className={['w-[0.5px]', isGlass ? 'bg-white/20' : 'bg-ios-separator', className].join(' ')}
    />
  );
}

/** Thanh tiến trình sức chứa của một khu gửi xe. */
export function ZoneBar({
  name,
  used,
  total,
  warm = false,
  last = false,
  /** true khi thanh nằm trong thẻ kính đã có padding riêng. */
  bare = false,
}: {
  name: string;
  used: number;
  total: number;
  warm?: boolean;
  last?: boolean;
  bare?: boolean;
}) {
  const { isGlass } = useTheme();
  const percent = total > 0 ? Math.min(100, Math.round((used / total) * 100)) : 0;

  return (
    <>
      <View className={bare ? '' : 'px-4 py-[13px]'}>
        <View className="flex-row items-baseline justify-between">
          <Text
            numberOfLines={1}
            className={[
              'flex-1 text-[15.5px] font-semibold tracking-tight',
              isGlass ? 'text-white' : 'text-ios-label',
            ].join(' ')}
          >
            {name}
          </Text>
          <Text
            className={[
              'ml-2 text-[13.5px] font-bold',
              warm ? 'text-ios-orange' : 'text-ios-green',
            ].join(' ')}
          >
            {used} / {total}
          </Text>
        </View>
        <View
          className={[
            'mt-2 h-[6px] overflow-hidden rounded-full',
            isGlass ? 'bg-white/15' : 'bg-black/[0.08]',
          ].join(' ')}
        >
          <View
            style={{ width: `${percent}%` }}
            className={['h-full rounded-full', warm ? 'bg-ios-orange' : 'bg-ios-green'].join(' ')}
          />
        </View>
      </View>
      {!last && !bare && <Separator />}
    </>
  );
}
