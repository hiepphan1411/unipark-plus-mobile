// ============================================================
// Cỡ hiển thị: ba mức có sẵn (Nhỏ, Vừa, Lớn) và Tuỳ chỉnh từng phần. Mỗi mức là ba hệ số nhân:
// - title:     chữ từ TITLE_FONT_SIZE trở lên (tiêu đề lớn, tiêu đề mục, con số lớn)
// - body:      chữ nhỏ hơn (nội dung, nhãn, chú thích)
// - component: chiều cao thành phần bấm được (nút, dòng danh sách, ô nhập, thanh tab…)
//
// "Vừa" = hệ số 1, đúng kích thước gốc của app, và là mặc định. Hệ số được áp ở shared/ui
// (Text, Button, ListRow, TextField…) nên màn hình không phải tự nhân cỡ chữ hay chiều cao.
// ============================================================

export type DisplaySizePreset = 'small' | 'medium' | 'large' | 'custom';

export interface DisplaySizes {
  title: number;
  body: number;
  component: number;
}

export const DISPLAY_SIZE_PRESETS: Record<Exclude<DisplaySizePreset, 'custom'>, DisplaySizes> = {
  small: { title: 0.9, body: 0.9, component: 0.9 },
  medium: { title: 1, body: 1, component: 1 },
  large: { title: 1.15, body: 1.15, component: 1.12 },
};

export const DISPLAY_SIZE_OPTIONS: DisplaySizePreset[] = ['small', 'medium', 'large', 'custom'];

export const DEFAULT_DISPLAY_SIZE: DisplaySizePreset = 'medium';

/** Biên độ của thanh tuỳ chỉnh: 80% đến 140%, mỗi nấc 5%. */
export const DISPLAY_SCALE_RANGE = { min: 0.8, max: 1.4, step: 0.05 } as const;

/** Chữ từ cỡ này trở lên tính là tiêu đề (tiêu đề mục 20px, tiêu đề màn 34px, số dư 40px…). */
export const TITLE_FONT_SIZE = 20;

export function isDisplaySizePreset(value: unknown): value is DisplaySizePreset {
  return (DISPLAY_SIZE_OPTIONS as unknown[]).includes(value);
}

/** Làm tròn về nấc 5% gần nhất trong biên độ cho phép. */
export function clampDisplayScale(value: unknown): number {
  const { min, max, step } = DISPLAY_SCALE_RANGE;
  const number = typeof value === 'number' && Number.isFinite(value) ? value : 1;
  const snapped = Math.round(number / step) * step;
  return Math.round(Math.min(max, Math.max(min, snapped)) * 100) / 100;
}

export function resolveDisplaySizes(
  preset: DisplaySizePreset,
  custom: DisplaySizes
): DisplaySizes {
  return preset === 'custom' ? custom : DISPLAY_SIZE_PRESETS[preset];
}
