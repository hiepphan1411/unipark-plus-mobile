import { useTheme } from '../../core/config/theme';

/** Màu icon phụ: icon trái của ô nhập, icon trạng thái mờ. */
export function useMutedIconColor(): string {
  return useTheme().ios.secondary;
}
