import type { ColorScheme } from './theme/palettes';

export const HERO_PRESET_IDS = {
  light: ['day-tea', 'day-bay', 'day-karst', 'day-terraces', 'day-mountains', 'day-coast'],
  dark: [
    'night-milkyway',
    'night-saigon',
    'night-hoian',
    'night-aurora',
    'night-forest',
    'night-lake',
  ],
} as const satisfies Record<ColorScheme, readonly string[]>;

export type HeroPresetId = (typeof HERO_PRESET_IDS)[ColorScheme][number];

/** Giá trị đặc biệt: dùng ảnh người dùng tự tải lên cho chế độ đó. */
export const CUSTOM_HERO = 'custom';

export type HeroChoice = HeroPresetId | typeof CUSTOM_HERO;

export const DEFAULT_HERO: Record<ColorScheme, HeroPresetId> = {
  light: 'day-tea',
  dark: 'night-milkyway',
};

export function isHeroChoice(scheme: ColorScheme, value: unknown): value is HeroChoice {
  return (
    value === CUSTOM_HERO ||
    (HERO_PRESET_IDS[scheme] as readonly string[]).includes(value as string)
  );
}

/**
 * Kiểu thẻ tổng quan (số dư, điểm uy tín, thống kê tháng). Sáu kiểu cố ý khác hẳn nhau:
 * - `accent`   màu nhấn đặc + vòng đồng tâm
 * - `aurora`   nền đêm với các quầng màu phát sáng (lấy từ màu nhấn)
 * - `glass`    kính mờ trên ảnh nền trang chủ
 * - `titanium` kim loại xám than, vệt sáng chéo
 * - `holo`     xà cừ ánh nhiều màu, chữ tối
 * - `minimal`  nền thẻ thường, lưới chấm và số dư màu nhấn
 */
export const CARD_STYLE_IDS = ['accent', 'aurora', 'glass', 'titanium', 'holo', 'minimal'] as const;

export type CardStyleId = (typeof CARD_STYLE_IDS)[number];

export const DEFAULT_CARD_STYLE: CardStyleId = 'accent';

export function isCardStyleId(value: unknown): value is CardStyleId {
  return (CARD_STYLE_IDS as readonly string[]).includes(value as string);
}
