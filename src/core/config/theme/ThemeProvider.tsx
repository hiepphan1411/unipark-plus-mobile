import React, { createContext, useContext, useMemo } from 'react';
import { View } from 'react-native';
import { vars } from 'nativewind';
import { useSettingsStore } from './settings.store';
import type { ThemePalette, UiStyle } from './palettes';
import { hexToRgbTriplet, IOS_COLORS, THEME_PALETTES } from './palettes';

// ============================================================
// Bơm màu nhấn của theme đang chọn vào CSS variable ở node gốc.
// Mọi class kiểu `bg-primary`, `text-primary` trong app sẽ tự đổi theo.
// ============================================================

export interface ThemeContextValue {
  palette: ThemePalette;
  uiStyle: UiStyle;
  /** true khi đang ở Liquid Glass – dùng để chọn màu chữ sáng/tối. */
  isGlass: boolean;
  ios: typeof IOS_COLORS;
}

const ThemeContext = createContext<ThemeContextValue | null>(null);

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const themeId = useSettingsStore((s) => s.themeId);
  const uiStyle = useSettingsStore((s) => s.uiStyle);

  const palette = THEME_PALETTES[themeId];

  const themeVars = useMemo(
    () =>
      vars({
        '--color-primary': hexToRgbTriplet(palette.primary),
        '--color-primary-dark': hexToRgbTriplet(palette.primaryDark),
        '--color-primary-light': hexToRgbTriplet(palette.primaryLight),
        '--color-on-primary': hexToRgbTriplet(palette.onPrimary),
        '--color-glass-base': hexToRgbTriplet(palette.glassBase),
        '--color-glass-deep': hexToRgbTriplet(palette.glassDeep),
      }),
    [palette]
  );

  const value = useMemo<ThemeContextValue>(
    () => ({
      palette,
      uiStyle,
      isGlass: uiStyle === 'liquid-glass',
      ios: IOS_COLORS,
    }),
    [palette, uiStyle]
  );

  return (
    <ThemeContext.Provider value={value}>
      <View style={[{ flex: 1 }, themeVars]}>{children}</View>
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
