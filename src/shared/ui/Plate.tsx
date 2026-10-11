import React from 'react';
import { View } from 'react-native';
import { Text } from './Text';

// ============================================================
// Biển số hiển thị như tấm biển thật (nền trắng, viền đen mảnh) - nhận ra ngay là biển số
// mà không cần thêm icon xe bên cạnh. Biển thật luôn trắng nên giữ trắng cả ở chế độ tối.
// ============================================================

export function PlateTag({ plate, size = 'md' }: { plate: string; size?: 'sm' | 'md' | 'lg' }) {
  const textClass =
    size === 'lg' ? 'text-[19px]' : size === 'sm' ? 'text-[13.5px]' : 'text-[16px]';
  const padClass =
    size === 'lg' ? 'px-[10px] py-[3px]' : size === 'sm' ? 'px-[6px] py-[1px]' : 'px-2 py-[2px]';

  return (
    <View
      className={[
        'self-start rounded-[7px] border-[1.5px] border-black/80 bg-white',
        padClass,
      ].join(' ')}
    >
      <Text
        numberOfLines={1}
        className={['font-bold tracking-[0.6px] text-black', textClass].join(' ')}
      >
        {plate}
      </Text>
    </View>
  );
}
