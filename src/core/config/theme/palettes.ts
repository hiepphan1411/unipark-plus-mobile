// ============================================================
// UniPark+ Mobile – Bảng màu nhấn (đồng bộ 8 theme của Web Admin)
// Nền & chữ giữ hệ màu iOS ở mọi theme; theme chỉ đổi màu nhấn
// (nút, icon tint, thanh tiến trình, môi trường Liquid Glass).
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

/** Phong cách trình bày màn hình chính. */
export type UiStyle = 'hig' | 'liquid-glass';

export interface ThemePalette {
  id: ThemeId;
  /** Tên thương hiệu của theme – không dịch. */
  name: string;
  /** Màu nhấn chính, dùng cho nút đặc và icon. */
  primary: string;
  /** Biến thể đậm hơn, dùng cho trạng thái nhấn giữ. */
  primaryDark: string;
  /** Biến thể sáng, dùng trên nền tối của Liquid Glass. */
  primaryLight: string;
  /** Màu chữ/icon nằm trên nền primary. */
  onPrimary: string;
  /** Nền môi trường Liquid Glass – lớp sáng hơn. */
  glassBase: string;
  /** Nền môi trường Liquid Glass – lớp sâu nhất. */
  glassDeep: string;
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
  },
  'liquid-glass': {
    id: 'liquid-glass',
    name: 'Liquid Glass',
    primary: '#007AFF',
    primaryDark: '#0056CC',
    primaryLight: '#64D2FF',
    onPrimary: '#ffffff',
    glassBase: '#1C1C1E',
    glassDeep: '#0A0A0C',
  },
};

export const THEME_IDS = Object.keys(THEME_PALETTES) as ThemeId[];
export const DEFAULT_THEME_ID: ThemeId = 'nature';
export const DEFAULT_UI_STYLE: UiStyle = 'hig';

/** Hệ màu iOS cố định – dùng cho các chỗ cần giá trị màu ở dạng JS (SVG, gradient, shadow). */
export const IOS_COLORS = {
  bg: '#f2f2f7',
  card: '#ffffff',
  label: '#000000',
  secondary: '#8e8e93',
  tertiary: '#c7c7cc',
  quaternary: '#d1d1d6',
  separator: 'rgba(60,60,67,0.13)',
  fill: 'rgba(120,120,128,0.12)',
  red: '#ff3b30',
  orange: '#ff9500',
  green: '#34c759',
  blue: '#007aff',
  indigo: '#5856d6',
  gray: '#8e8e93',
} as const;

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

/** Pha màu hex với độ mờ – dùng cho những API chỉ nhận chuỗi màu (gradient, shadow). */
export function withAlpha(hex: string, alpha: number): string {
  const [r, g, b] = hexToRgbTriplet(hex).split(' ');
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}
