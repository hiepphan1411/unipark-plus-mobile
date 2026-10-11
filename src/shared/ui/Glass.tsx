import React from 'react';
import { Platform, View } from 'react-native';
import type { ViewStyle } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useDisplaySizes, useTheme } from '../../core/config/theme';
import { BlurView } from './blur';
import { PressableScale } from './motion';
import { Text } from './Text';

// ============================================================
// Primitive cho phong cách Liquid Glass kiểu iOS 26.
//
// Theo đúng cách Apple chia lớp: NỘI DUNG nằm trên thẻ đặc (GlassCard), còn
// lớp ĐIỀU HƯỚNG nổi phía trên (thanh tab, nút header, nút quay lại) mới là kính mờ
// (GlassSurface). Kính đổi vật liệu theo chế độ: kính sáng trên nền sáng, kính khói trên nền tối.
// ============================================================

// Bóng mềm và rộng để lớp kính tách khỏi nội dung mà không thành viền cứng. Android không
// đổ bóng được cho view nền trong suốt nên chỉ dựa vào viền mảnh.
const GLASS_SHADOW: ViewStyle = Platform.select({
  ios: {
    shadowColor: '#000',
    shadowOpacity: 0.12,
    shadowRadius: 18,
    shadowOffset: { width: 0, height: 6 },
  },
  default: {},
}) as ViewStyle;

/**
 * Vật liệu kính: làm mờ phần phía sau, phủ màu thẻ mỏng, viền tóc và vệt chóa ở mép trên.
 * `radius` bắt buộc vì lớp bóng (ngoài) và lớp cắt (trong) phải bo cùng một bán kính.
 */
export function GlassSurface({
  children,
  radius,
  className = '',
  style,
  contentClassName = '',
}: {
  children?: React.ReactNode;
  radius: number;
  className?: string;
  style?: ViewStyle;
  /** Class cho lớp chứa nội dung bên trong (flex, padding…). */
  contentClassName?: string;
}) {
  const { isDark } = useTheme();

  return (
    <View style={[{ borderRadius: radius }, GLASS_SHADOW, style]} className={className}>
      <View
        style={{ borderRadius: radius }}
        className="flex-1 overflow-hidden border-[0.5px] border-ios-ink/[0.09]"
      >
        <BlurView intensity={60} tint={isDark ? 'dark' : 'light'} className="absolute inset-0" />
        <View pointerEvents="none" className="absolute inset-0 bg-ios-card/[0.72]" />
        {/* vệt chóa: nửa trên sáng hơn một chút, như mặt kính cong bắt sáng */}
        <LinearGradient
          pointerEvents="none"
          colors={
            isDark
              ? ['rgba(255,255,255,0.10)', 'rgba(255,255,255,0)']
              : ['rgba(255,255,255,0.65)', 'rgba(255,255,255,0)']
          }
          start={{ x: 0.5, y: 0 }}
          end={{ x: 0.5, y: 1 }}
          style={{ position: 'absolute', top: 0, left: 0, right: 0, height: '55%' }}
        />
        <View className={['flex-1', contentClassName].join(' ')}>{children}</View>
      </View>
    </View>
  );
}

/** Thẻ nội dung của Liquid Glass: màu thẻ đặc, bo lớn, không viền. */
export function GlassCard({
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

/** Nút tròn bằng kính (nút trên header, nút đóng…). */
export function GlassButton({
  children,
  onPress,
  size = 40,
  accessibilityLabel,
}: {
  children: React.ReactNode;
  onPress?: () => void;
  size?: number;
  accessibilityLabel?: string;
}) {
  const { component } = useDisplaySizes();
  const dimension = Math.round(size * component);

  return (
    <PressableScale
      onPress={onPress}
      scaleTo={0.88}
      dimTo={0.85}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      hitSlop={6}
    >
      <GlassSurface
        radius={dimension / 2}
        style={{ width: dimension, height: dimension }}
        contentClassName="items-center justify-center"
      >
        {children}
      </GlassSurface>
    </PressableScale>
  );
}

/** Ô lối tắt trên trang chủ: icon màu nhấn và nhãn ngắn trên thẻ. */
export function GlassShortcut({
  icon,
  label,
  onPress,
}: {
  icon: React.ReactNode;
  label: string;
  onPress?: () => void;
}) {
  const { component } = useDisplaySizes();

  return (
    <PressableScale
      grow
      onPress={onPress}
      scaleTo={0.94}
      contentStyle={{ minHeight: Math.round(84 * component) }}
      className="items-center justify-center gap-[9px] rounded-[22px] bg-ios-card px-1 py-3"
    >
      {icon}
      <Text
        numberOfLines={2}
        className="text-center text-[12px] font-medium leading-[15px] text-ios-label"
      >
        {label}
      </Text>
    </PressableScale>
  );
}
