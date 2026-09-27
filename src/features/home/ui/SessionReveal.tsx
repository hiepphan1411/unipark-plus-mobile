import React, { useEffect, useRef, useState } from 'react';
import { View, type LayoutChangeEvent } from 'react-native';
import Animated, {
  Easing,
  runOnJS,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withSpring,
  withTiming,
} from 'react-native-reanimated';

// Đóng nhanh, mở bằng lò xo nhẹ - cửa bật ra hai bên có quán tính như cửa trượt thật
const CLOSE_MS = 260;
const OPEN_SPRING = { damping: 18, stiffness: 140, mass: 0.9 };

interface SessionRevealProps {
  /** Đổi giá trị này (vd 'empty' -> id phiên) là chạy hiệu ứng đóng rồi mở cửa. */
  revealKey: string;
  children: React.ReactNode;
  /** Màu hai cánh cửa - lấy từ palette nên truyền qua style. */
  doorColor: string;
  /** Màu vạch giữa hai cánh. */
  seamColor: string;
}

// ============================================================
// Khung "mở ra hai bên" cho thẻ xe hiện tại: hai cánh cửa màu nhấn khép giữa thẻ rồi trượt
// ra hai phía để lộ nội dung mới. Nội dung cũ được giữ nguyên tới khi cửa khép kín mới đổi,
// nên người dùng không thấy thẻ nhảy nội dung giữa chừng.
// ============================================================
export function SessionReveal({ revealKey, children, doorColor, seamColor }: SessionRevealProps) {
  const [width, setWidth] = useState(0);
  const [shownKey, setShownKey] = useState(revealKey);
  // Giữ bản render cuối của nội dung đang hiện để dùng trong lúc cửa đang khép
  const lastChildren = useRef(children);
  if (shownKey === revealKey) {
    lastChildren.current = children;
  }

  // 1 = cửa mở hẳn, 0 = cửa khép kín. Mở app mà đã có xe thì chạy màn "mở cửa" ngay lần đầu.
  const open = useSharedValue(revealKey === 'empty' ? 1 : 0);
  const isFirstRun = useRef(true);

  useEffect(() => {
    if (isFirstRun.current) {
      isFirstRun.current = false;
      if (revealKey !== 'empty') {
        open.value = withDelay(180, withSpring(1, OPEN_SPRING));
      }
      return;
    }
    if (revealKey === shownKey) {
      return;
    }
    const swap = () => setShownKey(revealKey);
    open.value = withTiming(0, { duration: CLOSE_MS, easing: Easing.in(Easing.cubic) }, (done) => {
      if (done) {
        runOnJS(swap)();
      }
    });
  }, [revealKey, shownKey, open]);

  // Nội dung mới đã vào chỗ -> mở cửa
  useEffect(() => {
    if (shownKey === revealKey && open.value < 1) {
      open.value = withSpring(1, OPEN_SPRING);
    }
  }, [shownKey, revealKey, open]);

  const half = width / 2;

  const leftDoor = useAnimatedStyle(() => ({
    transform: [{ translateX: -open.value * (half + 2) }],
  }));
  const rightDoor = useAnimatedStyle(() => ({
    transform: [{ translateX: open.value * (half + 2) }],
  }));
  const content = useAnimatedStyle(() => ({
    opacity: 0.35 + open.value * 0.65,
    transform: [{ scale: 0.96 + open.value * 0.04 }],
  }));

  const onLayout = (event: LayoutChangeEvent) => setWidth(event.nativeEvent.layout.width);

  return (
    <View onLayout={onLayout} className="overflow-hidden">
      <Animated.View style={content}>
        {shownKey === revealKey ? children : lastChildren.current}
      </Animated.View>

      {width > 0 && (
        <>
          <Animated.View
            pointerEvents="none"
            style={[{ width: half, backgroundColor: doorColor }, leftDoor]}
            className="absolute bottom-0 left-0 top-0 items-end justify-center"
          >
            <View style={{ backgroundColor: seamColor }} className="h-[36%] w-[2px] rounded-full" />
          </Animated.View>
          <Animated.View
            pointerEvents="none"
            style={[{ width: half, backgroundColor: doorColor }, rightDoor]}
            className="absolute bottom-0 right-0 top-0 items-start justify-center"
          >
            <View style={{ backgroundColor: seamColor }} className="h-[36%] w-[2px] rounded-full" />
          </Animated.View>
        </>
      )}
    </View>
  );
}
