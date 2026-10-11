import React, { useRef, useState } from 'react';
import { View } from 'react-native';
import type { GestureResponderEvent } from 'react-native';
import { useTheme } from '../../core/config/theme';
import { MinusIcon, PlusIcon } from './icons';
import { PressableScale } from './motion';

// ============================================================
// Thanh trượt theo nấc: kéo trên rãnh hoặc bấm −/+ hai đầu, giá trị luôn rơi đúng một nấc.
// Không dùng thư viện slider (không có trong Expo Go); kéo bằng responder của React Native nên
// giữ được cử chỉ khi nằm trong ScrollView.
// ============================================================

const THUMB = 26;

export function StepSlider({
  value,
  min,
  max,
  step,
  onChange,
  accessibilityLabel,
  formatValue,
}: {
  value: number;
  min: number;
  max: number;
  step: number;
  onChange: (value: number) => void;
  accessibilityLabel: string;
  /** Chữ đọc cho trình đọc màn hình, vd "115%". */
  formatValue: (value: number) => string;
}) {
  const { palette } = useTheme();
  const trackRef = useRef<View>(null);
  const trackX = useRef(0);
  const [width, setWidth] = useState(0);

  const steps = Math.round((max - min) / step);
  const index = Math.round((value - min) / step);
  const ratio = steps > 0 ? index / steps : 0;

  const commit = (nextIndex: number) => {
    const clamped = Math.max(0, Math.min(steps, nextIndex));
    if (clamped !== index) {
      onChange(Math.round((min + clamped * step) * 100) / 100);
    }
  };

  const handleTouch = (event: GestureResponderEvent) => {
    if (width <= THUMB) {
      return;
    }
    const x = event.nativeEvent.pageX - trackX.current - THUMB / 2;
    commit(Math.round((x / (width - THUMB)) * steps));
  };

  return (
    <View className="flex-row items-center gap-3">
      <PressableScale
        onPress={() => commit(index - 1)}
        disabled={index <= 0}
        scaleTo={0.88}
        hitSlop={8}
        accessibilityRole="button"
        accessibilityLabel={`${accessibilityLabel} -`}
        className={['h-8 w-8 items-center justify-center rounded-full bg-ios-fill', index <= 0 ? 'opacity-40' : ''].join(' ')}
      >
        <MinusIcon size={15} color={palette.primary} strokeWidth={2.6} />
      </PressableScale>

      <View
        ref={trackRef}
        onLayout={(event) => {
          setWidth(event.nativeEvent.layout.width);
          trackRef.current?.measure((_x, _y, _w, _h, pageX) => {
            trackX.current = pageX;
          });
        }}
        onStartShouldSetResponder={() => true}
        onMoveShouldSetResponder={() => true}
        // Đang kéo thì không nhường cử chỉ cho ScrollView cha.
        onResponderTerminationRequest={() => false}
        onResponderGrant={(event) => {
          // Đo lại vị trí rãnh mỗi lần chạm - màn có thể đã cuộn ngang/xoay sau lần đo trước.
          trackRef.current?.measure((_x, _y, _w, _h, pageX) => {
            trackX.current = pageX;
          });
          handleTouch(event);
        }}
        onResponderMove={handleTouch}
        accessible
        accessibilityRole="adjustable"
        accessibilityLabel={accessibilityLabel}
        accessibilityValue={{ text: formatValue(value) }}
        accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
        onAccessibilityAction={(event) =>
          commit(index + (event.nativeEvent.actionName === 'increment' ? 1 : -1))
        }
        style={{ height: THUMB + 8 }}
        className="flex-1 justify-center"
      >
        {/* rãnh + phần đã chọn */}
        <View className="mx-[13px] h-[6px] overflow-hidden rounded-full bg-ios-ink/[0.1]">
          <View style={{ width: `${ratio * 100}%` }} className="h-full rounded-full bg-primary" />
        </View>
        {/* chấm đánh dấu từng nấc */}
        <View
          pointerEvents="none"
          className="absolute left-[13px] right-[13px] flex-row justify-between"
        >
          {Array.from({ length: steps + 1 }).map((_, stop) => (
            <View
              key={stop}
              className={[
                'h-[4px] w-[4px] rounded-full',
                stop <= index ? 'bg-on-primary/70' : 'bg-ios-ink/[0.22]',
              ].join(' ')}
            />
          ))}
        </View>
        {width > 0 && (
          <View
            pointerEvents="none"
            style={{
              position: 'absolute',
              left: ratio * (width - THUMB),
              width: THUMB,
              height: THUMB,
              borderRadius: THUMB / 2,
              shadowColor: '#000',
              shadowOpacity: 0.2,
              shadowRadius: 4,
              shadowOffset: { width: 0, height: 2 },
              elevation: 3,
            }}
            className="border-[0.5px] border-ios-ink/[0.08] bg-white"
          />
        )}
      </View>

      <PressableScale
        onPress={() => commit(index + 1)}
        disabled={index >= steps}
        scaleTo={0.88}
        hitSlop={8}
        accessibilityRole="button"
        accessibilityLabel={`${accessibilityLabel} +`}
        className={['h-8 w-8 items-center justify-center rounded-full bg-ios-fill', index >= steps ? 'opacity-40' : ''].join(' ')}
      >
        <PlusIcon size={15} color={palette.primary} strokeWidth={2.6} />
      </PressableScale>
    </View>
  );
}
