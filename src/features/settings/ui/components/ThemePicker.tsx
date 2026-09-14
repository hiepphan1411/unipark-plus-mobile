import React from 'react';
import { Text, View } from 'react-native';
import { useTranslation } from '../../../../core/config/i18n';
import type { ThemeId } from '../../../../core/config/theme';
import { THEME_IDS, THEME_PALETTES, useTheme } from '../../../../core/config/theme';
import { CheckIcon, PressableScale } from '../../../../shared/ui';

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
  const { isGlass } = useTheme();

  return (
    <View className="flex-row flex-wrap gap-[10px]">
      {THEME_IDS.map((id) => {
        const palette = THEME_PALETTES[id];
        const isActive = id === value;

        return (
          <PressableScale
            key={id}
            onPress={() => onChange(id)}
            scaleTo={0.96}
            accessibilityRole="radio"
            accessibilityState={{ selected: isActive }}
            style={{ width: '48%' }}
            className={[
              'overflow-hidden rounded-[16px] p-3',
              isGlass
                ? isActive
                  ? 'border-2 border-white/60 bg-white/[0.16]'
                  : 'border-[0.5px] border-white/20 bg-white/[0.09]'
                : isActive
                  ? 'border-2 border-primary bg-ios-card'
                  : 'border border-black/[0.06] bg-ios-card',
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
              className={[
                'mt-[10px] text-[14px] font-semibold tracking-tight',
                isGlass ? 'text-white' : 'text-ios-label',
              ].join(' ')}
            >
              {palette.name}
            </Text>
            <Text
              numberOfLines={2}
              className={[
                'mt-[2px] text-[11.5px] leading-[15px]',
                isGlass ? 'text-white/55' : 'text-ios-secondary',
              ].join(' ')}
            >
              {t(`settings.theme.descriptions.${id}`)}
            </Text>
          </PressableScale>
        );
      })}
    </View>
  );
}
