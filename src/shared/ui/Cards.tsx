import React, { useState } from 'react';
import { View } from 'react-native';
import Svg, { Circle } from 'react-native-svg';
import {
  interpolate,
  useAnimatedStyle,
  useDerivedValue,
  withSpring,
} from 'react-native-reanimated';
import { useDisplaySizes, useTheme, withAlpha } from '../../core/config/theme';
import { Animated, IOS_SPRING, PressableScale } from './motion';
import { Text } from './Text';

// ============================================================
// Thẻ số liệu, thanh chọn phân đoạn và vòng/thanh tiến trình.
// Tất cả dùng một màu nhấn đặc - không gradient - cho đúng tinh thần HIG.
// ============================================================

/** Ô số liệu: con số lớn, nhãn phía dưới; icon chỉ thêm khi thật sự cần. */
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
  const valueClass =
    tone === 'primary'
      ? 'text-primary'
      : tone === 'warning'
        ? 'text-ios-orange'
        : tone === 'danger'
          ? 'text-ios-red'
          : 'text-ios-label';

  const body = (
    <View className="min-h-[84px] flex-1 justify-between rounded-[22px] bg-ios-card p-[13px]">
      {(!!icon || !!hint) && (
        <View className="flex-row items-center justify-between">
          {icon}
          {!!hint && (
            <Text numberOfLines={1} className="text-[11px] font-medium text-ios-secondary">
              {hint}
            </Text>
          )}
        </View>
      )}
      <View>
        <Text
          numberOfLines={1}
          className={['text-[22px] font-bold tracking-tight', valueClass].join(' ')}
        >
          {value}
        </Text>
        <Text numberOfLines={2} className="mt-[1px] text-[12px] leading-[15px] text-ios-secondary">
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
 * Thanh chọn phân đoạn kiểu iOS 26: bo tròn hẳn, con trượt nền chạy bằng lò xo sang mục
 * được chọn thay vì nhảy cóc.
 */
export function Segmented<T extends string>({
  options,
  value,
  onChange,
}: {
  options: { value: T; label: string }[];
  value: T;
  onChange: (value: T) => void;
}) {
  const { ios, isDark } = useTheme();
  const { component } = useDisplaySizes();
  const height = Math.round(36 * component);
  const [trackWidth, setTrackWidth] = useState(0);

  const index = Math.max(
    0,
    options.findIndex((option) => option.value === value)
  );
  const segmentWidth = options.length > 0 ? (trackWidth - 6) / options.length : 0;

  const target = useDerivedValue(() => withSpring(index, IOS_SPRING), [index]);

  const thumbStyle = useAnimatedStyle(() => ({
    width: Math.max(0, segmentWidth),
    transform: [{ translateX: 3 + target.value * segmentWidth }],
  }));

  return (
    <View
      onLayout={(event) => setTrackWidth(event.nativeEvent.layout.width)}
      style={{ height }}
      className="flex-row overflow-hidden rounded-full bg-ios-fill p-[3px]"
    >
      {trackWidth > 0 && (
        <Animated.View
          pointerEvents="none"
          style={[
            {
              position: 'absolute',
              top: 3,
              bottom: 3,
              borderRadius: (height - 6) / 2,
              // Nền tối: con trượt xám sáng như UISegmentedControl, không dùng màu thẻ.
              backgroundColor: isDark ? ios.tertiary : ios.elevated,
              shadowColor: '#000',
              shadowOpacity: 0.1,
              shadowRadius: 4,
              shadowOffset: { width: 0, height: 1 },
              elevation: 1,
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
            scaleTo={0.96}
            dimTo={0.8}
            onPress={() => onChange(option.value)}
            className="h-full items-center justify-center"
          >
            <Text
              numberOfLines={1}
              className={[
                'text-[13.5px] tracking-tight text-ios-label',
                active ? 'font-semibold' : 'font-normal',
              ].join(' ')}
            >
              {option.label}
            </Text>
          </PressableScale>
        );
      })}
    </View>
  );
}

/** Vòng tiến trình một màu, dùng cho điểm uy tín. */
export function ProgressRing({
  progress,
  size = 132,
  thickness = 11,
  color,
  trackColor,
  children,
}: {
  /** 0 → 1. */
  progress: number;
  size?: number;
  thickness?: number;
  /** Mặc định màu nhấn; truyền màu khác khi vòng nằm trên nền màu nhấn. */
  color?: string;
  trackColor?: string;
  children?: React.ReactNode;
}) {
  const { palette } = useTheme();
  const stroke = color ?? palette.primary;

  const radius = (size - thickness) / 2;
  const circumference = 2 * Math.PI * radius;
  const clamped = Math.max(0, Math.min(1, progress));

  return (
    <View style={{ width: size, height: size }} className="items-center justify-center">
      <Svg width={size} height={size} style={{ position: 'absolute' }}>
        <Circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          strokeWidth={thickness}
          stroke={trackColor ?? withAlpha(stroke, 0.14)}
          fill="none"
        />
        <Circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          strokeWidth={thickness}
          stroke={stroke}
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
  height = 6,
}: {
  progress: number;
  tone?: 'primary' | 'success' | 'warning';
  height?: number;
}) {
  const { palette, ios } = useTheme();
  const clamped = Math.max(0, Math.min(1, progress));
  const target = useDerivedValue(() => withSpring(clamped, IOS_SPRING), [clamped]);

  const fillStyle = useAnimatedStyle(() => ({
    width: `${interpolate(target.value, [0, 1], [0, 100])}%`,
  }));

  const fillColor =
    tone === 'success'
      ? ios.green
      : tone === 'warning'
        ? ios.orange
        : palette.primary;

  return (
    <View style={{ height }} className="overflow-hidden rounded-full bg-ios-ink/[0.08]">
      <Animated.View
        style={[
          { height: '100%', borderRadius: 999, backgroundColor: fillColor },
          fillStyle,
        ]}
      />
    </View>
  );
}
