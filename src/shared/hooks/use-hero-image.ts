import type { ImageSourcePropType } from 'react-native';
import { CUSTOM_HERO, DEFAULT_HERO } from '../../core/config/home-appearance';
import type { ColorScheme } from '../../core/config/theme';
import { useSettingsStore, useTheme } from '../../core/config/theme';
import { HERO_IMAGES } from '../constants/images';
import type { HeroImage } from '../constants/images';

// ============================================================
// Ảnh nền trang chủ đang chọn cho một chế độ (mặc định: chế độ đang bật). Ảnh tự tải lên
// dùng luôn file gốc làm bản thu nhỏ - chỉ có một ảnh nên không đáng sinh thêm bản nhỏ.
// ============================================================

export function useHeroImage(schemeOverride?: ColorScheme): HeroImage {
  const { scheme: currentScheme } = useTheme();
  const scheme = schemeOverride ?? currentScheme;
  const choice = useSettingsStore((s) => s.hero[scheme]);
  const customUri = useSettingsStore((s) => s.heroCustom[scheme]);

  if (choice === CUSTOM_HERO && customUri) {
    const source: ImageSourcePropType = { uri: customUri };
    return { image: source, thumb: source };
  }
  return HERO_IMAGES[choice === CUSTOM_HERO ? DEFAULT_HERO[scheme] : choice];
}
