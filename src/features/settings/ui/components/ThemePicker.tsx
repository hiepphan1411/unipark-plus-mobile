import React from 'react';
import { View } from 'react-native';
import type { ThemeId } from '../../../../core/config/theme';
import {
  resolvePalette,
  THEME_IDS,
  THEME_PALETTES,
  useTheme,
} from '../../../../core/config/theme';
import {
  CheckIcon,
  Group,
  PressableScale,
  Text,
} from '../../../../shared/ui';

// ============================================================
// Chọn màu nhấn kiểu iOS: một hàng chấm màu, chấm đang chọn có vòng viền và dấu tích,
// tên màu hiện bên dưới. Gọn hơn lưới thẻ mô tả cũ mà vẫn thấy trước kết quả.
// ============================================================

const SWATCH = 34;

export function ThemePicker({
  value,
  onChange,
}: {
  value: ThemeId;
  onChange: (id: ThemeId) => void;
}) {
  const { scheme } = useTheme();

  return (
    <Group>
      <View className="flex-row flex-wrap gap-y-4 px-2 pb-3 pt-4">
        {THEME_IDS.map((id) => {
          // Chấm màu hiện đúng màu nhấn sẽ dùng ở chế độ đang bật (bản tối sáng hơn bản sáng).
          const palette = resolvePalette(THEME_PALETTES[id], scheme);
          const isActive = id === value;

          return (
            <PressableScale
              key={id}
              onPress={() => onChange(id)}
              scaleTo={0.88}
              accessibilityRole="radio"
              accessibilityLabel={palette.name}
              accessibilityState={{ selected: isActive }}
              style={{ width: '20%' }}
              className="items-center"
            >
              {/* Vòng ngoài cùng màu chỉ hiện khi đang chọn, cách chấm một khe như iOS */}
              <View
                style={{
                  width: SWATCH + 8,
                  height: SWATCH + 8,
                  borderRadius: (SWATCH + 8) / 2,
                  borderColor: isActive ? palette.primary : 'transparent',
                }}
                className="items-center justify-center border-2"
              >
                <View
                  style={{
                    width: SWATCH,
                    height: SWATCH,
                    borderRadius: SWATCH / 2,
                    backgroundColor: palette.primary,
                  }}
                  className="items-center justify-center"
                >
                  {isActive && <CheckIcon size={16} color={palette.onPrimary} strokeWidth={3} />}
                </View>
              </View>
            </PressableScale>
          );
        })}
      </View>
      <Text className="px-4 pb-4 text-center text-[13px] text-ios-secondary">
        {THEME_PALETTES[value].name}
      </Text>
    </Group>
  );
}
