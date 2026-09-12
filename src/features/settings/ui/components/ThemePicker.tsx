import React from 'react';
import { Pressable, Text, View } from 'react-native';
import { useTranslation } from '../../../../core/config/i18n';
import type { ThemeId } from '../../../../core/config/theme';
import { THEME_IDS, THEME_PALETTES } from '../../../../core/config/theme';
import { CheckIcon } from '../../../../shared/ui';

// ============================================================
// Lưới chọn màu chủ đề. Mỗi ô hiển thị đúng cặp màu của theme đó nên
// người dùng thấy trước kết quả mà không cần áp dụng thử.
// ============================================================

export function ThemePicker({
  value,
  onChange,
}: {
  value: ThemeId;
  onChange: (id: ThemeId) => void;
}) {
  const { t } = useTranslation();

  return (
    <View className="flex-row flex-wrap gap-[10px]">
      {THEME_IDS.map((id) => {
        const palette = THEME_PALETTES[id];
        const isActive = id === value;

        return (
          <Pressable
            key={id}
            onPress={() => onChange(id)}
            accessibilityRole="radio"
            accessibilityState={{ selected: isActive }}
            style={{ width: '48%' }}
            className={[
              'overflow-hidden rounded-[14px] bg-ios-card p-3 active:opacity-80',
              isActive ? 'border-2 border-primary' : 'border border-black/[0.06]',
            ].join(' ')}
          >
            <View className="flex-row items-center gap-2">
              <View
                style={{ backgroundColor: palette.primary }}
                className="h-[26px] w-[26px] items-center justify-center rounded-full"
              >
                {isActive && (
                  <CheckIcon size={14} color={palette.onPrimary} strokeWidth={3} />
                )}
              </View>
              <View
                style={{ backgroundColor: palette.primaryLight }}
                className="h-[18px] w-[18px] rounded-full"
              />
              <View
                style={{ backgroundColor: palette.glassBase }}
                className="h-[14px] w-[14px] rounded-full"
              />
            </View>

            <Text
              numberOfLines={1}
              className="mt-[10px] text-[14px] font-semibold tracking-tight text-ios-label"
            >
              {palette.name}
            </Text>
            <Text numberOfLines={2} className="mt-[2px] text-[11.5px] leading-[15px] text-ios-secondary">
              {t(`settings.theme.descriptions.${id}`)}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}
