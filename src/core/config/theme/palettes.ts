// ============================================================
// UniPark+ Mobile – Bảng màu nhấn (đồng bộ 8 theme của Web Admin) và hệ màu iOS
// cho hai chế độ sáng/tối. Theme chỉ đổi màu nhấn (nút, chữ liên kết, thanh tiến
// trình, nút quét NFC); nền và chữ đi theo chế độ sáng/tối của hệ iOS.
// ============================================================

export type ThemeId =
  | 'nature'
  | 'luxury'
  | 'pastel'
  | 'sunset'
  | 'monochrome'
  | 'latte'
  | 'lavender'
  | 'solarized'
  | 'liquid-glass';

/**
 * Phong cách trình bày. Cả hai cùng hình khối Liquid Glass của iOS 26 (thẻ bo lớn, nút viên
 * thuốc, thanh tab và nút header là lớp kính nổi), chỉ khác bảng màu nền/chữ:
 * - `liquid-glass` (mặc định): nền sáng.
 * - `dark`: nền đen, thẻ xám đậm, màu nhấn sáng hơn cho đủ tương phản.
 */
export type UiStyle = 'liquid-glass' | 'dark';

export type ColorScheme = 'light' | 'dark';

export function colorSchemeOf(style: UiStyle): ColorScheme {
  return style === 'dark' ? 'dark' : 'light';
}

export interface ThemePalette {
  id: ThemeId;
  /** Tên thương hiệu của theme – không dịch. */
  name: string;
  /** Màu nhấn chính, dùng cho nút đặc và icon. */
  primary: string;
  /** Biến thể đậm hơn, dùng cho trạng thái nhấn giữ. */
  primaryDark: string;
  /** Biến thể sáng, dùng cho logo và ô xem trước màu. */
  primaryLight: string;
  /** Màu chữ/icon nằm trên nền primary. */
  onPrimary: string;
  /** Tông tối của theme - dùng cho logo (khối lục giác, dấu cộng). */
  glassBase: string;
  /** Tông tối nhất của theme. */
  glassDeep: string;
  /**
   * Màu nhấn thay thế khi ở chế độ tối: màu gốc của vài theme quá tối trên nền đen
   * (nút Monochrome đen tuyền sẽ biến mất), nên mỗi theme khai một tông sáng hơn.
   */
  dark: Pick<ThemePalette, 'primary' | 'primaryDark' | 'onPrimary'>;
}

export const THEME_PALETTES: Record<ThemeId, ThemePalette> = {
  nature: {
    id: 'nature',
    name: 'Nature Green',
    primary: '#059669',
    primaryDark: '#047857',
    primaryLight: '#7ff0c4',
    onPrimary: '#ffffff',
    glassBase: '#062b21',
    glassDeep: '#041914',
    dark: { primary: '#10b981', primaryDark: '#059669', onPrimary: '#ffffff' },
  },
  luxury: {
    id: 'luxury',
    name: 'Luxury',
    primary: '#ca8a04',
    primaryDark: '#a16207',
    primaryLight: '#fde68a',
    onPrimary: '#ffffff',
    glassBase: '#2b220a',
    glassDeep: '#1a1405',
    dark: { primary: '#d69e0b', primaryDark: '#ca8a04', onPrimary: '#ffffff' },
  },
  pastel: {
    id: 'pastel',
    name: 'Pastel Sweet',
    primary: '#ec4899',
    primaryDark: '#be185d',
    primaryLight: '#fbcfe8',
    onPrimary: '#ffffff',
    glassBase: '#2e0a1c',
    glassDeep: '#1c0511',
    dark: { primary: '#f472b6', primaryDark: '#ec4899', onPrimary: '#ffffff' },
  },
  sunset: {
    id: 'sunset',
    name: 'Warm Sunset',
    primary: '#ea580c',
    primaryDark: '#c2410c',
    primaryLight: '#fed7aa',
    onPrimary: '#ffffff',
    glassBase: '#2d1206',
    glassDeep: '#1b0a03',
    dark: { primary: '#f97316', primaryDark: '#ea580c', onPrimary: '#ffffff' },
  },
  monochrome: {
    id: 'monochrome',
    name: 'Monochrome',
    primary: '#18181b',
    primaryDark: '#09090b',
    primaryLight: '#d4d4d8',
    onPrimary: '#ffffff',
    glassBase: '#1c1c1f',
    glassDeep: '#0b0b0d',
    dark: { primary: '#f4f4f5', primaryDark: '#d4d4d8', onPrimary: '#18181b' },
  },
  latte: {
    id: 'latte',
    name: 'Latte / Coffee',
    primary: '#7b4e29',
    primaryDark: '#5d4037',
    primaryLight: '#e7d3bf',
    onPrimary: '#ffffff',
    glassBase: '#2a1b0f',
    glassDeep: '#180f08',
    dark: { primary: '#b07a4f', primaryDark: '#8d5d38', onPrimary: '#ffffff' },
  },
  lavender: {
    id: 'lavender',
    name: 'Lavender',
    primary: '#7c3aed',
    primaryDark: '#6d28d9',
    primaryLight: '#ddd6fe',
    onPrimary: '#ffffff',
    glassBase: '#1f1038',
    glassDeep: '#130923',
    dark: { primary: '#8b5cf6', primaryDark: '#7c3aed', onPrimary: '#ffffff' },
  },
  solarized: {
    id: 'solarized',
    name: 'Solarized Light',
    primary: '#b58900',
    primaryDark: '#8a6800',
    primaryLight: '#f5e6b3',
    onPrimary: '#ffffff',
    glassBase: '#2b2410',
    glassDeep: '#191507',
    dark: { primary: '#cb9a0c', primaryDark: '#b58900', onPrimary: '#ffffff' },
  },
  // Khoá 'liquid-glass' giữ nguyên để không làm hỏng cài đặt đã lưu; tên hiển thị đổi thành
  // "iOS Blue" cho khỏi trùng với phong cách Liquid Glass.
  'liquid-glass': {
    id: 'liquid-glass',
    name: 'iOS Blue',
    primary: '#007AFF',
    primaryDark: '#0056CC',
    primaryLight: '#64D2FF',
    onPrimary: '#ffffff',
    glassBase: '#1C1C1E',
    glassDeep: '#0A0A0C',
    dark: { primary: '#0A84FF', primaryDark: '#0071E3', onPrimary: '#ffffff' },
  },
};

export const THEME_IDS = Object.keys(THEME_PALETTES) as ThemeId[];
export const DEFAULT_THEME_ID: ThemeId = 'nature';
export const DEFAULT_UI_STYLE: UiStyle = 'liquid-glass';

/**
 * Hệ màu iOS cho một chế độ. Màn hình lấy bộ đang dùng qua `useTheme().ios` để vẽ SVG, tint
 * icon, gradient… - không import thẳng IOS_COLORS_LIGHT/DARK (trừ ảnh xem trước trong Cài đặt,
 * nơi cần vẽ đúng màu của chế độ *còn lại*).
 */
export interface IosColors {
  bg: string;
  card: string;
  /** Thẻ nằm trên thẻ (ô bên trong bảng trượt, con trượt của Segmented). */
  elevated: string;
  label: string;
  secondary: string;
  tertiary: string;
  quaternary: string;
  separator: string;
  fill: string;
  /** Màu "mực": đen ở chế độ sáng, trắng ở chế độ tối - dùng pha lớp phủ nhạt. */
  ink: string;
  red: string;
  orange: string;
  yellow: string;
  green: string;
  blue: string;
  indigo: string;
  purple: string;
  gray: string;
}

export const IOS_COLORS_LIGHT: IosColors = {
  bg: '#f2f2f7',
  card: '#ffffff',
  elevated: '#ffffff',
  label: '#000000',
  secondary: '#8e8e93',
  tertiary: '#c7c7cc',
  quaternary: '#d1d1d6',
  separator: 'rgba(60,60,67,0.13)',
  fill: 'rgba(120,120,128,0.12)',
  ink: '#000000',
  red: '#ff3b30',
  orange: '#ff9500',
  yellow: '#ffcc00',
  green: '#34c759',
  blue: '#007aff',
  indigo: '#5856d6',
  purple: '#af52de',
  gray: '#8e8e93',
};

// Bảng tối theo màu hệ thống iOS: nền đen tuyền, thẻ #1c1c1e, màu trạng thái sáng hơn bản sáng.
export const IOS_COLORS_DARK: IosColors = {
  bg: '#000000',
  card: '#1c1c1e',
  elevated: '#2c2c2e',
  label: '#ffffff',
  secondary: '#98989f',
  tertiary: '#636366',
  quaternary: '#3a3a3c',
  separator: 'rgba(255,255,255,0.13)',
  fill: 'rgba(210,210,220,0.12)',
  ink: '#ffffff',
  red: '#ff453a',
  orange: '#ff9f0a',
  yellow: '#ffd60a',
  green: '#30d158',
  blue: '#0a84ff',
  indigo: '#5e5ce6',
  purple: '#bf5af2',
  gray: '#8e8e93',
};

export const IOS_COLOR_SETS: Record<ColorScheme, IosColors> = {
  light: IOS_COLORS_LIGHT,
  dark: IOS_COLORS_DARK,
};

/**
 * Phần RGB của separator/fill. Độ mờ cố định ở tailwind.config.js (0.13 và 0.12) nên chế độ
 * tối chỉ cần đổi sắc: trắng 13% trên thẻ #1c1c1e ra đúng vạch kẻ tối của iOS.
 */
export const IOS_TRANSLUCENT_RGB: Record<ColorScheme, { separator: string; fill: string }> = {
  light: { separator: '60 60 67', fill: '120 120 128' },
  dark: { separator: '255 255 255', fill: '210 210 220' },
};

/** Palette thực dùng: thay màu nhấn bằng bản dành cho nền tối khi ở chế độ tối. */
export function resolvePalette(palette: ThemePalette, scheme: ColorScheme): ThemePalette {
  return scheme === 'dark' ? { ...palette, ...palette.dark } : palette;
}

/** '#059669' -> '5 150 105' để nhét vào CSS variable mà Tailwind đọc được với alpha. */
export function hexToRgbTriplet(hex: string): string {
  const normalized = hex.replace('#', '');
  const full =
    normalized.length === 3
      ? normalized
          .split('')
          .map((c) => c + c)
          .join('')
      : normalized;
  const int = parseInt(full, 16);
  return `${(int >> 16) & 255} ${(int >> 8) & 255} ${int & 255}`;
}

function hexToHsl(hex: string): [number, number, number] {
  const [r, g, b] = hexToRgbTriplet(hex)
    .split(' ')
    .map((value) => Number(value) / 255);
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const l = (max + min) / 2;
  if (max === min) {
    return [0, 0, l];
  }
  const d = max - min;
  const s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
  const h =
    max === r ? (g - b) / d + (g < b ? 6 : 0) : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return [h * 60, s, l];
}

function hslToHex(h: number, s: number, l: number): string {
  const k = (n: number) => (n + h / 30) % 12;
  const a = s * Math.min(l, 1 - l);
  const channel = (n: number) =>
    Math.round(255 * (l - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1)))))
      .toString(16)
      .padStart(2, '0');
  return `#${channel(0)}${channel(8)}${channel(4)}`;
}

/**
 * Xoay sắc độ của màu nhấn (quầng màu kiểu Cực quang) và giữ độ sáng ở mức phát sáng được.
 * Màu gần xám (Monochrome) mượn sắc chàm, nếu không cả ba quầng đều xám ngắt.
 */
export function shiftHue(hex: string, degrees: number): string {
  const [h, s, l] = hexToHsl(hex);
  const isGray = s < 0.15;
  const hue = ((((isGray ? 245 : h) + degrees) % 360) + 360) % 360;
  return hslToHex(hue, isGray ? 0.65 : s, isGray ? 0.58 : Math.min(Math.max(l, 0.42), 0.62));
}

/** Pha màu hex với độ mờ – dùng cho những API chỉ nhận chuỗi màu (gradient, shadow). */
export function withAlpha(hex: string, alpha: number): string {
  const [r, g, b] = hexToRgbTriplet(hex).split(' ');
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}
