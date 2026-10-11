import React, { createContext, useContext, useEffect, useMemo } from 'react';
import { Appearance, Platform, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { vars } from 'nativewind';
import { useSettingsStore } from './settings.store';
import type { ColorScheme, IosColors, ThemePalette, UiStyle } from './palettes';
import {
  colorSchemeOf,
  hexToRgbTriplet,
  IOS_COLOR_SETS,
  IOS_TRANSLUCENT_RGB,
  resolvePalette,
  THEME_PALETTES,
} from './palettes';

// ============================================================
// Bơm màu của theme + chế độ sáng/tối vào CSS variable ở node gốc.
// Mọi class kiểu `bg-primary`, `bg-ios-card`, `text-ios-label` trong app tự đổi theo,
// không màn nào phải rẽ nhánh màu theo chế độ.
// ============================================================

export interface ThemeContextValue {
  /** Palette đã đổi sang màu nhấn bản tối khi đang ở chế độ tối. */
  palette: ThemePalette;
  uiStyle: UiStyle;
  scheme: ColorScheme;
  isDark: boolean;
  /** Hệ màu iOS của chế độ đang dùng, cho những chỗ cần giá trị JS (SVG, tint, gradient). */
  ios: IosColors;
}

const ThemeContext = createContext<ThemeContextValue | null>(null);

/** Tên biến CSS của từng màu iOS - khớp với khai báo trong tailwind.config.js. */
const IOS_VAR_KEYS: (keyof IosColors)[] = [
  'bg',
  'card',
  'elevated',
  'label',
  'secondary',
  'tertiary',
  'quaternary',
  'ink',
  'red',
  'orange',
  'yellow',
  'green',
  'blue',
  'indigo',
  'purple',
  'gray',
];

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const themeId = useSettingsStore((s) => s.themeId);
  const uiStyle = useSettingsStore((s) => s.uiStyle);

  const scheme = colorSchemeOf(uiStyle);
  const palette = useMemo(() => resolvePalette(THEME_PALETTES[themeId], scheme), [themeId, scheme]);
  const ios = IOS_COLOR_SETS[scheme];

  const themeVars = useMemo(() => {
    const iosVars = Object.fromEntries(
      IOS_VAR_KEYS.map((key) => [`--ios-${key}`, hexToRgbTriplet(ios[key])])
    );
    return vars({
      '--color-primary': hexToRgbTriplet(palette.primary),
      '--color-primary-dark': hexToRgbTriplet(palette.primaryDark),
      '--color-primary-light': hexToRgbTriplet(palette.primaryLight),
      '--color-on-primary': hexToRgbTriplet(palette.onPrimary),
      '--color-glass-base': hexToRgbTriplet(palette.glassBase),
      '--color-glass-deep': hexToRgbTriplet(palette.glassDeep),
      '--ios-separator': IOS_TRANSLUCENT_RGB[scheme].separator,
      '--ios-fill': IOS_TRANSLUCENT_RGB[scheme].fill,
      ...iosVars,
    });
  }, [palette, ios, scheme]);

  // Alert, bàn phím, công tắc hệ thống… là thành phần native, không đọc CSS variable -
  // phải báo cho hệ điều hành biết app đang ở chế độ nào thì chúng mới đổi theo.
  useEffect(() => {
    if (Platform.OS !== 'web') {
      Appearance.setColorScheme(scheme);
    }
  }, [scheme]);

  const value = useMemo<ThemeContextValue>(
    () => ({ palette, uiStyle, scheme, isDark: scheme === 'dark', ios }),
    [palette, uiStyle, scheme, ios]
  );

  return (
    <ThemeContext.Provider value={value}>
      <View style={[{ flex: 1, backgroundColor: ios.bg }, themeVars]}>
        <StatusBar style={scheme === 'dark' ? 'light' : 'dark'} />
        {children}
      </View>
    </ThemeContext.Provider>
  );
}

export function useTheme(): ThemeContextValue {
  const ctx = useContext(ThemeContext);
  if (!ctx) {
    throw new Error('useTheme phải được gọi bên trong <ThemeProvider>');
  }
  return ctx;
}
