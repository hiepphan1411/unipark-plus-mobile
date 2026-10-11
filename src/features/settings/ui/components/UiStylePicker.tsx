import React from 'react';
import { View } from 'react-native';
import { useTranslation } from '../../../../core/config/i18n';
import type { IosColors, UiStyle } from '../../../../core/config/theme';
import {
  colorSchemeOf,
  IOS_COLOR_SETS,
  resolvePalette,
  THEME_PALETTES,
  useSettingsStore,
  useTheme,
} from '../../../../core/config/theme';
import {
  CheckIcon,
  PressableScale,
  Text,
} from '../../../../shared/ui';

// ============================================================
// Chọn giao diện sáng (Liquid Glass) hoặc tối bằng hai ảnh thu nhỏ - nhìn là biết chọn gì,
// không cần chữ mô tả. Ảnh vẽ bằng màu của CHÍNH chế độ đó (không theo chế độ đang bật),
// nên màu đặt qua `style` thay vì token className.
// ============================================================

function StylePreview({
  colors,
  primary,
  onPrimary,
}: {
  colors: IosColors;
  primary: string;
  onPrimary: string;
}) {
  return (
    <View
      style={{ backgroundColor: colors.bg }}
      className="h-[112px] w-full overflow-hidden rounded-[12px] p-[9px]"
    >
      <View style={{ backgroundColor: colors.label, opacity: 0.75 }} className="h-[7px] w-[38px] rounded-full" />
      <View style={{ backgroundColor: primary }} className="mt-[7px] rounded-[10px] p-[7px]">
        <View style={{ backgroundColor: onPrimary, opacity: 0.6 }} className="h-[5px] w-[26px] rounded-full" />
        <View style={{ backgroundColor: onPrimary }} className="mt-[5px] h-[9px] w-[46px] rounded-full" />
      </View>
      <View style={{ backgroundColor: colors.card }} className="mt-[6px] h-[16px] rounded-[8px]" />
      <View className="absolute bottom-[7px] left-[9px] right-[9px] flex-row gap-[5px]">
        <View
          style={{ backgroundColor: colors.card, borderColor: colors.separator }}
          className="h-[16px] flex-1 flex-row items-center justify-around rounded-full border-[0.5px] px-2"
        >
          {[0, 1, 2, 3].map((index) => (
            <View
              key={index}
              style={{ backgroundColor: index === 0 ? primary : colors.secondary }}
              className="h-[5px] w-[5px] rounded-full"
            />
          ))}
        </View>
        <View style={{ backgroundColor: primary }} className="h-[16px] w-[16px] rounded-full" />
      </View>
    </View>
  );
}

export function UiStylePicker({
  value,
  onChange,
}: {
  value: UiStyle;
  onChange: (style: UiStyle) => void;
}) {
  const { t } = useTranslation();
  const { palette } = useTheme();
  const themeId = useSettingsStore((s) => s.themeId);

  const options: { id: UiStyle; title: string }[] = [
    { id: 'liquid-glass', title: t('settings.uiStyle.liquidGlass') },
    { id: 'dark', title: t('settings.uiStyle.dark') },
  ];

  return (
    <View className="flex-row gap-3">
      {options.map((option) => {
        const isActive = option.id === value;
        const scheme = colorSchemeOf(option.id);
        const preview = resolvePalette(THEME_PALETTES[themeId], scheme);

        return (
          <PressableScale
            key={option.id}
            grow
            onPress={() => onChange(option.id)}
            scaleTo={0.96}
            accessibilityRole="radio"
            accessibilityLabel={option.title}
            accessibilityState={{ selected: isActive }}
            className={[
              'rounded-[22px] border-2 bg-ios-card p-[9px]',
              isActive ? 'border-primary' : 'border-transparent',
            ].join(' ')}
          >
            <StylePreview
              colors={IOS_COLOR_SETS[scheme]}
              primary={preview.primary}
              onPrimary={preview.onPrimary}
            />

            <View className="mt-[10px] flex-row items-center gap-[6px] px-[2px] pb-[2px]">
              <Text className="flex-1 text-[15px] font-semibold tracking-tight text-ios-label">
                {option.title}
              </Text>
              {isActive ? (
                <View className="h-[20px] w-[20px] items-center justify-center rounded-full bg-primary">
                  <CheckIcon size={12} color={palette.onPrimary} strokeWidth={3} />
                </View>
              ) : (
                <View className="h-[20px] w-[20px] rounded-full border-[1.5px] border-ios-quaternary" />
              )}
            </View>
          </PressableScale>
        );
      })}
    </View>
  );
}
