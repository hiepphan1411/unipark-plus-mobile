import React, { useEffect } from 'react';
import { Pressable, View } from 'react-native';
import type { PressableProps, ViewStyle } from 'react-native';
import Animated, {
  Easing,
  Extrapolation,
  interpolate,
  useAnimatedScrollHandler,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import type { SharedValue } from 'react-native-reanimated';

// ============================================================
// Lớp chuyển động dùng chung – toàn bộ app đi qua đúng một bộ đường cong
// nên mọi màn có cùng "nhịp tay" giống hệ điều hành iOS.
//
// QUY TẮC: KHÔNG đặt `className` lên `Animated.*`.
// NativeWind chỉ nhận diện className trên đúng những component đã đăng ký
// interop, và khi có đăng ký thì nó lại gộp lẫn với style động của Reanimated.
// Vì vậy toàn app chia hai lớp: `Animated.View` chỉ nhận style hoạt ảnh, còn
// `View`/`Text` lồng bên trong giữ nguyên className. Cách này không phụ thuộc
// vào chi tiết cài đặt của thư viện nào.
// ============================================================

export { Animated };

/** Lò xo chuẩn của iOS: nảy rất nhẹ, dừng nhanh – dùng cho mọi chuyển động vị trí. */
export const IOS_SPRING = {
  damping: 22,
  stiffness: 260,
  mass: 0.9,
  overshootClamping: false,
} as const;

/** Lò xo "chắc tay" cho phản hồi khi nhấn, không được nảy. */
export const IOS_SPRING_TIGHT = {
  damping: 26,
  stiffness: 420,
  mass: 0.7,
  overshootClamping: true,
} as const;

/** Đường cong ease-out của iOS, dùng cho mờ dần / hiện dần. */
export const IOS_EASING = Easing.bezier(0.22, 1, 0.36, 1);

export const TIMING_FAST = { duration: 180, easing: IOS_EASING } as const;
export const TIMING_BASE = { duration: 280, easing: IOS_EASING } as const;

// ------------------------------------------------------------
// Phản hồi khi nhấn
// ------------------------------------------------------------

export interface PressableScaleProps extends Omit<PressableProps, 'style'> {
  children: React.ReactNode;
  className?: string;
  /** Tỉ lệ thu nhỏ lúc nhấn giữ. Thẻ lớn nên nhỏ hơn nút nhỏ. */
  scaleTo?: number;
  /** Độ mờ đi lúc nhấn giữ. */
  dimTo?: number;
  style?: ViewStyle;
  /**
   * Style của lớp Pressable bên trong - nơi mang nền/viền của nút. Chiều cao tính theo
   * "Cỡ hiển thị" phải đặt ở đây, đặt ở `style` (lớp ngoài) thì nền nút không giãn theo.
   */
  contentStyle?: ViewStyle;
  /** true khi phần tử nằm trong hàng flex và cần tự giãn. */
  grow?: boolean;
}

/**
 * Nút/thẻ có phản hồi nhấn kiểu iOS: thu nhỏ mượt lúc nhấn, bật lại bằng lò xo.
 * Dùng thay `Pressable` ở mọi chỗ người dùng chạm được.
 */
export function PressableScale({
  children,
  className = '',
  scaleTo = 0.97,
  dimTo = 0.9,
  style,
  contentStyle,
  grow = false,
  disabled,
  ...pressableProps
}: PressableScaleProps) {
  const pressed = useSharedValue(0);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: 1 - pressed.value * (1 - scaleTo) }],
    opacity: 1 - pressed.value * (1 - dimTo),
  }));

  return (
    <Animated.View style={[grow ? { flex: 1 } : null, style, animatedStyle]}>
      <Pressable
        disabled={disabled}
        onPressIn={() => {
          pressed.value = withTiming(1, { duration: 90, easing: IOS_EASING });
        }}
        onPressOut={() => {
          pressed.value = withSpring(0, IOS_SPRING_TIGHT);
        }}
        // grow đặt flex ở lớp bao ngoài, nên lớp trong cũng phải giãn theo,
        // nếu không thẻ sẽ thấp hơn hàng khi các ô cạnh nhau lệch chiều cao.
        // Dùng flexGrow chứ không dùng flex-1: flex-1 đặt flexBasis 0 làm chiều cao cố định
        // (h-10…) của nút bị bỏ qua và nút co lại bằng đúng dòng chữ.
        className={[grow ? 'grow' : '', className].filter(Boolean).join(' ')}
        style={contentStyle}
        {...pressableProps}
      >
        {children}
      </Pressable>
    </Animated.View>
  );
}

// ------------------------------------------------------------
// Xuất hiện khi màn hình dựng lên
// ------------------------------------------------------------

/**
 * Khối trượt lên + hiện dần khi vừa gắn vào cây. `index` xếp so le từng khối
 * để nội dung "rót" xuống theo thứ tự thay vì bật ra cùng lúc.
 */
export function Appear({
  children,
  index = 0,
  distance = 14,
  className = '',
  style,
}: {
  children: React.ReactNode;
  index?: number;
  distance?: number;
  className?: string;
  style?: ViewStyle;
}) {
  const progress = useSharedValue(0);

  useEffect(() => {
    progress.value = withDelay(
      Math.min(index, 8) * 45,
      withSpring(1, IOS_SPRING)
    );
  }, [index, progress]);

  const animatedStyle = useAnimatedStyle(() => ({
    opacity: progress.value,
    transform: [{ translateY: (1 - progress.value) * distance }],
  }));

  return (
    <Animated.View style={[style, animatedStyle]}>
      <View className={className}>{children}</View>
    </Animated.View>
  );
}

// ------------------------------------------------------------
// Header co lại / ẩn theo hướng cuộn
// ------------------------------------------------------------

export interface CollapsibleHeaderMotion {
  /** Gắn vào Animated.ScrollView để nhận vị trí cuộn ở luồng UI. */
  scrollHandler: ReturnType<typeof useAnimatedScrollHandler>;
  scrollY: SharedValue<number>;
  /** 0 = header nở hết, 1 = đã co thành thanh nhỏ. */
  collapse: SharedValue<number>;
  /** 0 = đang hiện, 1 = đã trượt khỏi màn hình. */
  hidden: SharedValue<number>;
}

/**
 * Theo dõi cuộn để header vừa co lại (tiêu đề lớn -> tiêu đề nhỏ) vừa tự ẩn
 * khi vuốt lên và trở lại ngay khi vuốt xuống - đúng nếp của iOS.
 *
 * `collapseDistance` là quãng cuộn để tiêu đề co hết cỡ.
 */
export function useCollapsibleHeader(
  collapseDistance = 56
): CollapsibleHeaderMotion {
  const scrollY = useSharedValue(0);
  const collapse = useSharedValue(0);
  const hidden = useSharedValue(0);
  const lastY = useSharedValue(0);
  /** Đích hiện tại của `hidden`, giữ riêng để không khởi động lại hoạt ảnh. */
  const hiddenTarget = useSharedValue(0);

  const scrollHandler = useAnimatedScrollHandler({
    onScroll: (event) => {
      const y = event.contentOffset.y;
      scrollY.value = y;
      collapse.value = interpolate(
        y,
        [0, collapseDistance],
        [0, 1],
        Extrapolation.CLAMP
      );

      const delta = y - lastY.value;
      // Chỉ đổi trạng thái khi đã cuộn qua vùng co, nếu không header sẽ
      // giật lên xuống ngay lúc mới chạm đầu danh sách.
      let next = hiddenTarget.value;
      if (y > collapseDistance + 12 && delta > 4) {
        next = 1;
      } else if (delta < -6 || y <= collapseDistance) {
        next = 0;
      }

      // Gọi withTiming ở mọi khung hình sẽ khởi động lại đường cong liên tục
      // và header gần như đứng yên, nên chỉ chạy khi đích thật sự đổi.
      if (next !== hiddenTarget.value) {
        hiddenTarget.value = next;
        hidden.value = withTiming(next, TIMING_BASE);
      }
      lastY.value = y;
    },
  });

  return { scrollHandler, scrollY, collapse, hidden };
}
