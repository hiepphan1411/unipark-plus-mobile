import React from 'react';
import { Text, View } from 'react-native';
import { BlurView } from './blur';
import { LinearGradient } from 'expo-linear-gradient';
import { useTheme, withAlpha } from '../../core/config/theme';
import { PressableScale } from './motion';

// ============================================================
// Primitive cho phong cách "Liquid Glass": nền tối có các vệt sáng
// để lớp kính mờ khúc xạ, thẻ kính, nút kính.
// Màu nền lấy từ theme đang chọn (glassBase / glassDeep / primary).
// ============================================================

/** Nền môi trường: gradient nền + 3 quầng sáng để lớp kính có gì đó để khúc xạ. */
export function GlassBackground() {
  const { palette } = useTheme();

  return (
    <>
      <LinearGradient
        colors={[palette.glassBase, palette.glassDeep]}
        style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 }}
      />
      <LinearGradient
        colors={[withAlpha(palette.primaryLight, 0.55), withAlpha(palette.primaryLight, 0)]}
        start={{ x: 0.05, y: 0 }}
        end={{ x: 0.75, y: 0.6 }}
        style={{
          position: 'absolute',
          top: -80,
          left: -120,
          width: 460,
          height: 420,
          borderRadius: 999,
        }}
      />
      <LinearGradient
        colors={[withAlpha(palette.primary, 0.75), withAlpha(palette.primary, 0)]}
        start={{ x: 1, y: 0 }}
        end={{ x: 0.2, y: 0.9 }}
        style={{
          position: 'absolute',
          top: -40,
          right: -140,
          width: 420,
          height: 380,
          borderRadius: 999,
        }}
      />
      <LinearGradient
        colors={[withAlpha(palette.primaryLight, 0.3), withAlpha(palette.primaryLight, 0)]}
        start={{ x: 0.5, y: 1 }}
        end={{ x: 0.5, y: 0 }}
        style={{
          position: 'absolute',
          bottom: -120,
          left: -40,
          width: 480,
          height: 420,
          borderRadius: 999,
        }}
      />
    </>
  );
}

export function GlassCard({
  children,
  className = '',
  intensity = 28,
}: {
  children: React.ReactNode;
  className?: string;
  intensity?: number;
}) {
  return (
    <View
      className={[
        'overflow-hidden rounded-[28px] border-[0.5px] border-white/35',
        className,
      ].join(' ')}
    >
      <BlurView intensity={intensity} tint="light" className="w-full">
        <LinearGradient
          colors={['rgba(255,255,255,0.24)', 'rgba(255,255,255,0.07)']}
          start={{ x: 0.1, y: 0 }}
          end={{ x: 0.9, y: 1 }}
        >
          {/* vệt sáng mép trên, tạo cảm giác mặt kính bắt sáng */}
          <View pointerEvents="none" className="absolute left-0 right-0 top-0 h-[1px] bg-white/55" />
          {children}
        </LinearGradient>
      </BlurView>
    </View>
  );
}

/** Thẻ kính nhuốm màu cảnh báo (dùng cho nhắc nhở vi phạm). */
export function GlassAlertCard({
  children,
  onPress,
  className = '',
}: {
  children: React.ReactNode;
  onPress?: () => void;
  className?: string;
}) {
  const content = (
    <View
      className={[
        'overflow-hidden rounded-[26px] border-[0.5px] border-ios-orange/45',
        className,
      ].join(' ')}
    >
      <BlurView intensity={24} tint="light">
        <LinearGradient
          colors={['rgba(255,212,121,0.28)', 'rgba(255,212,121,0.10)']}
          start={{ x: 0.1, y: 0 }}
          end={{ x: 0.9, y: 1 }}
        >
          {children}
        </LinearGradient>
      </BlurView>
    </View>
  );

  if (!onPress) {
    return content;
  }
  return (
    <PressableScale onPress={onPress} scaleTo={0.985}>
      {content}
    </PressableScale>
  );
}

export function GlassButton({
  children,
  className = '',
  onPress,
}: {
  children: React.ReactNode;
  className?: string;
  onPress?: () => void;
}) {
  return (
    <PressableScale
      onPress={onPress}
      scaleTo={0.92}
      className={[
        'items-center justify-center rounded-[23px] border-[0.5px] border-white/35 bg-white/[0.16]',
        className,
      ].join(' ')}
    >
      {children}
    </PressableScale>
  );
}

/** Cột số liệu trên nền kính. */
export function GlassStat({
  value,
  label,
  tone = 'default',
}: {
  value: string | number;
  label: string;
  tone?: 'default' | 'warning';
}) {
  return (
    <View className="flex-1 items-center px-1 py-3">
      <Text
        className={[
          'text-[23px] font-bold tracking-tight',
          tone === 'warning' ? 'text-ios-yellow' : 'text-white',
        ].join(' ')}
      >
        {value}
      </Text>
      <Text className="mt-[3px] text-[11.5px] font-semibold text-white/60">{label}</Text>
    </View>
  );
}

/** Tiêu đề mục trên nền kính. */
export function GlassSectionHeader({
  title,
  subtitle,
  right,
}: {
  title: string;
  subtitle?: string;
  right?: React.ReactNode;
}) {
  return (
    <View className="mt-2 flex-row items-center justify-between px-1">
      <View className="min-w-0 flex-1">
        <Text className="text-[17px] font-bold tracking-tight text-white">{title}</Text>
        {!!subtitle && (
          <Text className="mt-[2px] text-[12px] font-medium text-white/55">{subtitle}</Text>
        )}
      </View>
      {right}
    </View>
  );
}

/** Ô phím tắt vuông trên nền kính. */
export function GlassShortcut({
  icon,
  label,
  onPress,
}: {
  icon: React.ReactNode;
  label: string;
  onPress?: () => void;
}) {
  return (
    <PressableScale
      grow
      onPress={onPress}
      scaleTo={0.93}
      className="min-h-[78px] items-center justify-center gap-2 overflow-hidden rounded-[22px] border-[0.5px] border-white/25 bg-white/[0.13]"
    >
      {icon}
      <Text
        numberOfLines={2}
        className="px-1 text-center text-[10.5px] font-semibold leading-[13px] text-white/85"
      >
        {label}
      </Text>
    </PressableScale>
  );
}
