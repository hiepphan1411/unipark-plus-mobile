import { useTheme } from '../../core/config/theme';

// ============================================================
// Vài màu ở dạng giá trị JS mà component nhận qua prop (icon SVG, tintColor).
// Gom lại một chỗ để màn hình không tự viết mã màu.
// ============================================================

/** Màu icon phụ: icon trái của ô nhập, icon trạng thái mờ. */
export function useMutedIconColor(): string {
  return useTheme().ios.secondary;
}
