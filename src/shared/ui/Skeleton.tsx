import React, { useEffect } from 'react';
import { Platform, View } from 'react-native';
import type { DimensionValue, ViewStyle } from 'react-native';
import {
  cancelAnimation,
  Easing,
  makeMutable,
  useAnimatedStyle,
  useReducedMotion,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import { TITLE_FONT_SIZE } from '../../core/config/display-size';
import { useDisplaySizes } from '../../core/config/theme';
import { useFeatureCardTheme } from './FeatureCard';
import { Animated } from './motion';

// ============================================================
// Khối giữ chỗ trong lúc dữ liệu đang tải - cùng nhịp với `animate-pulse` của Tailwind: mờ
// xuống 50% rồi sáng lại, chu kỳ 2s, đường cong cubic-bezier(0.4, 0, 0.6, 1).
//
// Không dùng class `animate-pulse` của NativeWind: hoạt ảnh CSS của NativeWind v4 còn thử
// nghiệm và quy ước của app là không đặt className lên Animated.*. Mọi khối đọc chung MỘT shared
// value nên cả màn mờ/sáng cùng lúc, khối gắn vào sau cũng không lệch pha.
//
// Giữ chỗ phải chiếm đúng chỗ của phần tử thật (SkeletonText cao bằng lineHeight của dòng chữ,
// SkeletonRow cao bằng ListRow) để khi dữ liệu về nội dung không bị xô.
// ============================================================

const PULSE_EASING = Easing.bezier(0.4, 0, 0.6, 1);
const PULSE_HALF_MS = 1000;

const pulse = makeMutable(1);
/** Số khối đang hiện - chỉ chạy hoạt ảnh khi còn ít nhất một khối, hết khối thì dừng hẳn. */
let pulseUsers = 0;

function retainPulse(): () => void {
  pulseUsers += 1;
  if (pulseUsers === 1) {
    pulse.value = withRepeat(
      withSequence(
        withTiming(0.5, { duration: PULSE_HALF_MS, easing: PULSE_EASING }),
        withTiming(1, { duration: PULSE_HALF_MS, easing: PULSE_EASING })
      ),
      -1
    );
  }
  return () => {
    pulseUsers -= 1;
    if (pulseUsers === 0) {
      cancelAnimation(pulse);
      pulse.value = 1;
    }
  };
}

const FILL: ViewStyle = { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 };

export interface SkeletonProps {
  width?: DimensionValue;
  height?: DimensionValue;
  /** Bo góc; khối lớn (thẻ, ảnh) truyền lớn hơn, ô tròn truyền nửa cạnh. */
  radius?: number;
  /** Chỉ cho lề và vị trí (mt-2, self-center…) - màu do khối tự chọn. */
  className?: string;
}

/**
 * Một khối xám nhấp nháy. Nằm trong FeatureCard thì lấy màu theo kiểu thẻ (trắng mờ trên nền
 * màu nhấn, đen mờ trên Xà cừ), ngoài thẻ dùng "mực" mờ nên sáng/tối đều thấy.
 */
export function Skeleton({ width, height, radius = 6, className = '' }: SkeletonProps) {
  const card = useFeatureCardTheme();
  // Bật "Giảm chuyển động" thì khối đứng yên - vẫn đủ báo là đang tải.
  const reduceMotion = useReducedMotion();

  useEffect(() => (reduceMotion ? undefined : retainPulse()), [reduceMotion]);

  const pulseStyle = useAnimatedStyle(() => ({ opacity: reduceMotion ? 1 : pulse.value }));

  return (
    <View
      className={className}
      style={{ width, height, borderRadius: radius, overflow: 'hidden' }}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    >
      <Animated.View style={[FILL, pulseStyle]}>
        <View className={['flex-1', card ? card.skeleton : 'bg-ios-ink/[0.08]'].join(' ')} />
      </Animated.View>
    </View>
  );
}

/**
 * Giữ chỗ một dòng chữ: khung cao bằng lineHeight (nhân theo Cỡ hiển thị giống `Text`) để dữ
 * liệu về không xô dòng, thanh xám bên trong thấp hơn cho giống nét chữ.
 *
 * `width` dạng phần trăm chỉ đúng khi khung nằm trong cột giãn hết bề ngang; đặt cạnh phần tử
 * khác trên một hàng thì truyền số.
 */
export function SkeletonText({
  size,
  lineHeight,
  width = '60%',
  className = '',
}: {
  /** Cỡ chữ của dòng thật (px, trước khi nhân Cỡ hiển thị). */
  size: number;
  /** lineHeight của dòng thật; bỏ trống = mặc định của nền tảng (~1.25 lần cỡ chữ). */
  lineHeight?: number;
  width?: DimensionValue;
  className?: string;
}) {
  const { title, body } = useDisplaySizes();
  // Bản web không đổi cỡ chữ (xem Text.tsx) nên khung giữ chỗ cũng không nhân.
  const factor = Platform.OS === 'web' ? 1 : size >= TITLE_FONT_SIZE ? title : body;
  const line = Math.round((lineHeight ?? size * 1.25) * factor);
  const bar = Math.round(size * factor * 0.72);

  return (
    <View
      className={className}
      style={{ height: line, justifyContent: 'center', width: typeof width === 'number' ? width : undefined }}
    >
      <Skeleton width={width} height={bar} radius={Math.max(4, Math.round(bar * 0.3))} />
    </View>
  );
}

/**
 * Giữ chỗ một dòng `ListRow`: cùng chiều cao, lề, cột icon và vạch ngăn, nên danh sách thật
 * thay vào đúng chỗ.
 */
export function SkeletonRow({
  titleWidth = '55%',
  subtitle = true,
  subtitleWidth = '80%',
  value = false,
  icon = false,
  last = false,
}: {
  titleWidth?: DimensionValue;
  subtitle?: boolean;
  subtitleWidth?: DimensionValue;
  /** Có ô giá trị bên phải (số tiền, nhãn trạng thái). */
  value?: boolean;
  icon?: boolean;
  last?: boolean;
}) {
  const { component } = useDisplaySizes();

  return (
    <>
      <View
        style={{ minHeight: Math.round(50 * component), paddingVertical: Math.round(11 * component) }}
        className="flex-row items-center gap-3 px-4"
      >
        {icon && <Skeleton width={26} height={26} radius={8} />}
        <View className="min-w-0 flex-1">
          <SkeletonText size={16.5} width={titleWidth} />
          {subtitle && (
            <SkeletonText size={13} lineHeight={17} width={subtitleWidth} className="mt-[2px]" />
          )}
        </View>
        {value && <SkeletonText size={16} width={68} />}
      </View>
      {/* Vạch ngăn vẽ tại chỗ: ListGroup đã import file này (Metric) nên không import ngược lại */}
      {!last && (
        <View style={{ marginLeft: icon ? 54 : 16 }} className="h-[0.5px] bg-ios-separator" />
      )}
    </>
  );
}
