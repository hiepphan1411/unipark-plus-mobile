import React, { useState } from 'react';
import { Text, View } from 'react-native';
import Svg, { Circle, Defs, LinearGradient as SvgGradient, Stop } from 'react-native-svg';
import {
  interpolate,
  useAnimatedStyle,
  useDerivedValue,
  withSpring,
} from 'react-native-reanimated';
import { IOS_COLORS, useTheme, withAlpha } from '../../core/config/theme';
import { Animated, IOS_SPRING, PressableScale } from './motion';

// ============================================================
// Thẻ số liệu, thanh chọn phân đoạn và vòng tiến trình.
// Tất cả tự đổi màu theo phong cách đang bật nên dùng được ở cả hai chế độ.
// ============================================================

/** Ô số liệu vuông: icon nhỏ, con số lớn, nhãn phía dưới. */
export function StatTile({
  icon,
  value,
  label,
  hint,
  tone = 'default',
  onPress,
}: {
  icon?: React.ReactNode;
  value: string | number;
  label: string;
  hint?: string;
  tone?: 'default' | 'primary' | 'warning' | 'danger';
  onPress?: () => void;
}) {
  const { isGlass } = useTheme();

  const valueClass =
    tone === 'primary'
      ? isGlass
        ? 'text-primary-light'
        : 'text-primary'
      : tone === 'warning'
        ? isGlass
          ? 'text-ios-yellow'
          : 'text-ios-orange'
        : tone === 'danger'
          ? 'text-ios-red'
          : isGlass
            ? 'text-white'
            : 'text-ios-label';

  const body = (
    <View
      className={[
        'min-h-[92px] flex-1 justify-between rounded-[18px] p-[13px]',
        isGlass
          ? 'border-[0.5px] border-white/20 bg-white/[0.10]'
          : 'border border-black/[0.04] bg-ios-card',
      ].join(' ')}
    >
      <View className="flex-row items-center justify-between">
        {icon}
        {!!hint && (
          <Text
            numberOfLines={1}
            className={[
              'text-[10.5px] font-bold',
              isGlass ? 'text-white/45' : 'text-ios-tertiary',
            ].join(' ')}
          >
            {hint}
          </Text>
        )}
      </View>
      <View>
        <Text
          numberOfLines={1}
          className={['text-[22px] font-bold tracking-tighter', valueClass].join(' ')}
        >
          {value}
        </Text>
        <Text
          numberOfLines={2}
          className={[
            'mt-[1px] text-[11.5px] font-semibold leading-[14px]',
            isGlass ? 'text-white/55' : 'text-ios-secondary',
          ].join(' ')}
        >
          {label}
        </Text>
      </View>
    </View>
  );

  if (!onPress) {
    return body;
  }
  return (
    <PressableScale grow onPress={onPress} scaleTo={0.96}>
      {body}
    </PressableScale>
  );
}

/**
 * Thanh chọn phân đoạn kiểu iOS: con trượt nền chạy bằng lò xo sang mục
 * được chọn thay vì nhảy cóc.
 */
export function Segmented<T extends string>({
  options,
  value,
  onChange,
}: {
  options: { value: T; label: string; count?: number }[];
  value: T;
  onChange: (value: T) => void;
}) {
  const { isGlass } = useTheme();
  const [trackWidth, setTrackWidth] = useState(0);

  const index = Math.max(
    0,
    options.findIndex((option) => option.value === value)
  );
  const segmentWidth = options.length > 0 ? trackWidth / options.length : 0;

  const target = useDerivedValue(() => withSpring(index, IOS_SPRING), [index]);

  const thumbStyle = useAnimatedStyle(() => ({
    width: Math.max(0, segmentWidth - 4),
    transform: [{ translateX: 2 + target.value * segmentWidth }],
  }));

  return (
    <View
      onLayout={(event) => setTrackWidth(event.nativeEvent.layout.width)}
      className={[
        'h-[38px] flex-row overflow-hidden rounded-[12px] p-[2px]',
        isGlass ? 'border-[0.5px] border-white/[0.18] bg-white/[0.10]' : 'bg-ios-fill',
      ].join(' ')}
    >
      {trackWidth > 0 && (
        <Animated.View
          pointerEvents="none"
          style={[
            {
              position: 'absolute',
              top: 2,
              bottom: 2,
              borderRadius: 10,
              borderWidth: isGlass ? 0.5 : 1,
              borderColor: isGlass ? 'rgba(255,255,255,0.35)' : 'rgba(0,0,0,0.04)',
              backgroundColor: isGlass ? 'rgba(255,255,255,0.30)' : IOS_COLORS.card,
            },
            thumbStyle,
          ]}
        />
      )}

      {options.map((option) => {
        const active = option.value === value;
        return (
          <PressableScale
            key={option.value}
            grow
            scaleTo={0.95}
            dimTo={0.8}
            onPress={() => onChange(option.value)}
            className="h-full flex-row items-center justify-center gap-[5px]"
          >
            <Text
              numberOfLines={1}
              className={[
                'text-[13px] tracking-tight',
                active ? 'font-bold' : 'font-medium',
                isGlass
                  ? active
                    ? 'text-white'
                    : 'text-white/55'
                  : active
                    ? 'text-ios-label'
                    : 'text-ios-secondary',
              ].join(' ')}
            >
              {option.label}
            </Text>
            {typeof option.count === 'number' && (
              <View
                className={[
                  'min-w-[18px] items-center rounded-full px-[5px] py-[1px]',
                  isGlass
                    ? active
                      ? 'bg-white/30'
                      : 'bg-white/[0.12]'
                    : active
                      ? 'bg-primary/15'
                      : 'bg-black/[0.05]',
                ].join(' ')}
              >
                <Text
                  className={[
                    'text-[10px] font-bold',
                    isGlass ? 'text-white/85' : active ? 'text-primary' : 'text-ios-secondary',
                  ].join(' ')}
                >
                  {option.count}
                </Text>
              </View>
            )}
          </PressableScale>
        );
      })}
    </View>
  );
}

/** Vòng tiến trình có gradient, dùng cho điểm uy tín. */
export function ProgressRing({
  progress,
  size = 132,
  thickness = 11,
  children,
}: {
  /** 0 → 1. */
  progress: number;
  size?: number;
  thickness?: number;
  children?: React.ReactNode;
}) {
  const { palette, isGlass } = useTheme();

  const radius = (size - thickness) / 2;
  const circumference = 2 * Math.PI * radius;
  const clamped = Math.max(0, Math.min(1, progress));

  return (
    <View style={{ width: size, height: size }} className="items-center justify-center">
      <Svg width={size} height={size} style={{ position: 'absolute' }}>
        <Defs>
          <SvgGradient id="ringGradient" x1="0%" y1="0%" x2="100%" y2="100%">
            <Stop offset="0%" stopColor={isGlass ? palette.primaryLight : palette.primary} />
            <Stop offset="100%" stopColor={isGlass ? '#ffffff' : palette.primaryDark} />
          </SvgGradient>
        </Defs>
        <Circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          strokeWidth={thickness}
          stroke={isGlass ? 'rgba(255,255,255,0.16)' : withAlpha(palette.primary, 0.12)}
          fill="none"
        />
        <Circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          strokeWidth={thickness}
          stroke="url(#ringGradient)"
          strokeLinecap="round"
          strokeDasharray={`${circumference * clamped} ${circumference}`}
          fill="none"
          transform={`rotate(-90 ${size / 2} ${size / 2})`}
        />
      </Svg>
      <View className="items-center">{children}</View>
    </View>
  );
}

/** Thanh tiến trình ngang mảnh, chạy mượt khi giá trị đổi. */
export function ProgressBar({
  progress,
  tone = 'primary',
  height = 7,
}: {
  progress: number;
  tone?: 'primary' | 'success' | 'warning';
  height?: number;
}) {
  const { palette, isGlass } = useTheme();
  const clamped = Math.max(0, Math.min(1, progress));
  const target = useDerivedValue(() => withSpring(clamped, IOS_SPRING), [clamped]);

  const fillStyle = useAnimatedStyle(() => ({
    width: `${interpolate(target.value, [0, 1], [0, 100])}%`,
  }));

  const fillColor =
    tone === 'success'
      ? IOS_COLORS.green
      : tone === 'warning'
        ? IOS_COLORS.orange
        : isGlass
          ? palette.primaryLight
          : palette.primary;

  return (
    <View
      style={{ height }}
      className={[
        'overflow-hidden rounded-full',
        isGlass ? 'bg-white/15' : 'bg-black/[0.08]',
      ].join(' ')}
    >
      <Animated.View
        style={[
          { height: '100%', borderRadius: 999, backgroundColor: fillColor },
          fillStyle,
        ]}
      />
    </View>
  );
}
