import React from 'react';
import { Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useTranslation } from '../../../../core/config/i18n';
import type { UiStyle } from '../../../../core/config/theme';
import { useTheme, withAlpha } from '../../../../core/config/theme';
import { CheckIcon, PressableScale } from '../../../../shared/ui';

// ============================================================
// Chọn phong cách trang chủ bằng hai ảnh thu nhỏ mô phỏng đúng bố cục
// thật của từng bản - nhìn là biết chọn gì, không phải đọc mô tả.
// ============================================================

function HigPreview() {
  const { palette } = useTheme();

  return (
    <View className="h-[104px] w-full overflow-hidden rounded-[10px] bg-ios-bg p-[9px]">
      <View className="h-[7px] w-[38px] rounded-full bg-ios-label/70" />
      <View className="mt-[7px] rounded-[6px] bg-white p-[7px]">
        <View className="h-[5px] w-[26px] rounded-full bg-ios-tertiary" />
        <View className="mt-[5px] h-[9px] w-[46px] rounded-full bg-ios-label/80" />
        <View className="mt-[7px] flex-row gap-[5px]">
          <View
            style={{ backgroundColor: palette.primary }}
            className="h-[12px] flex-1 rounded-[4px]"
          />
          <View
            style={{ backgroundColor: withAlpha(palette.primary, 0.15) }}
            className="h-[12px] flex-1 rounded-[4px]"
          />
        </View>
      </View>
      <View className="mt-[6px] gap-[4px] rounded-[6px] bg-white p-[7px]">
        <View className="h-[4px] w-full rounded-full bg-ios-tertiary" />
        <View className="h-[4px] w-3/4 rounded-full bg-ios-tertiary" />
      </View>
    </View>
  );
}

function GlassPreview() {
  const { palette } = useTheme();

  return (
    <View className="h-[104px] w-full overflow-hidden rounded-[10px]">
      <LinearGradient
        colors={[palette.glassBase, palette.glassDeep]}
        style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 }}
      />
      <LinearGradient
        colors={[withAlpha(palette.primary, 0.8), withAlpha(palette.primary, 0)]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={{
          position: 'absolute',
          top: -22,
          left: -16,
          width: 110,
          height: 90,
          borderRadius: 999,
        }}
      />
      <View className="flex-1 p-[9px]">
        <View className="h-[7px] w-[38px] rounded-full bg-white/70" />
        <View className="mt-[7px] rounded-[9px] border-[0.5px] border-white/35 bg-white/[0.16] p-[7px]">
          <View className="h-[5px] w-[26px] rounded-full bg-white/40" />
          <View className="mt-[5px] h-[9px] w-[46px] rounded-full bg-white/85" />
          <View className="mt-[7px] flex-row gap-[5px]">
            <View className="h-[12px] flex-1 rounded-full bg-white" />
            <View className="h-[12px] w-[12px] rounded-full border-[0.5px] border-white/35 bg-white/20" />
          </View>
        </View>
        <View className="mt-[6px] flex-row gap-[5px]">
          <View className="h-[18px] flex-1 rounded-[7px] border-[0.5px] border-white/25 bg-white/[0.13]" />
          <View className="h-[18px] flex-1 rounded-[7px] border-[0.5px] border-white/25 bg-white/[0.13]" />
        </View>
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
  const { palette, isGlass } = useTheme();

  const options: {
    id: UiStyle;
    title: string;
    description: string;
    preview: React.ReactNode;
  }[] = [
    {
      id: 'hig',
      title: t('settings.uiStyle.hig'),
      description: t('settings.uiStyle.higDesc'),
      preview: <HigPreview />,
    },
    {
      id: 'liquid-glass',
      title: t('settings.uiStyle.liquidGlass'),
      description: t('settings.uiStyle.liquidGlassDesc'),
      preview: <GlassPreview />,
    },
  ];

  return (
    <View className="flex-row gap-3">
      {options.map((option) => {
        const isActive = option.id === value;

        return (
          <PressableScale
            key={option.id}
            grow
            onPress={() => onChange(option.id)}
            scaleTo={0.96}
            accessibilityRole="radio"
            accessibilityState={{ selected: isActive }}
            className={[
              'rounded-[18px] p-[9px]',
              isGlass
                ? isActive
                  ? 'border-2 border-white/60 bg-white/[0.16]'
                  : 'border-[0.5px] border-white/20 bg-white/[0.09]'
                : isActive
                  ? 'border-2 border-primary bg-ios-card'
                  : 'border border-black/[0.06] bg-ios-card',
            ].join(' ')}
          >
            {option.preview}

            <View className="mt-[10px] flex-row items-center gap-[6px] px-[2px]">
              <Text
                className={[
                  'flex-1 text-[14px] font-semibold tracking-tight',
                  isGlass ? 'text-white' : 'text-ios-label',
                ].join(' ')}
              >
                {option.title}
              </Text>
              {isActive && (
                <View
                  className={[
                    'h-[18px] w-[18px] items-center justify-center rounded-full',
                    isGlass ? 'bg-white' : 'bg-primary',
                  ].join(' ')}
                >
                  <CheckIcon
                    size={11}
                    color={isGlass ? palette.glassDeep : palette.onPrimary}
                    strokeWidth={3}
                  />
                </View>
              )}
            </View>
            <Text
              className={[
                'mt-[3px] px-[2px] text-[11.5px] leading-[15px]',
                isGlass ? 'text-white/55' : 'text-ios-secondary',
              ].join(' ')}
            >
              {option.description}
            </Text>
          </PressableScale>
        );
      })}
    </View>
  );
}
