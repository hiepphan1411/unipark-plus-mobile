import { IOS_COLORS, useTheme } from '../../core/config/theme';

// ============================================================
// Vài màu ở dạng giá trị JS mà component nhận qua prop (icon SVG, tintColor).
// Gom lại một chỗ để màn hình không phải tự viết nhánh isGlass ở mỗi icon.
// ============================================================

/** Màu icon phụ: icon trái của ô nhập, icon trạng thái mờ. */
export function useMutedIconColor(): string {
  const { isGlass } = useTheme();
  return isGlass ? 'rgba(255,255,255,0.6)' : IOS_COLORS.secondary;
}
