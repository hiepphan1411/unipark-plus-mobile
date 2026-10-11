import { useMemo } from 'react';
import { create } from 'zustand';
import AsyncStorage from '@react-native-async-storage/async-storage';
import type { Language } from '../i18n';
import { DEFAULT_LANGUAGE, isSupportedLanguage } from '../i18n';
import type { TabKey } from '../tabs';
import { DEFAULT_TABS, MAX_QUICK_TABS, normalizeTabs } from '../tabs';
import type { DisplaySizePreset, DisplaySizes } from '../display-size';
import {
  clampDisplayScale,
  DEFAULT_DISPLAY_SIZE,
  DISPLAY_SIZE_PRESETS,
  isDisplaySizePreset,
  resolveDisplaySizes,
} from '../display-size';
import type { CardStyleId, HeroChoice } from '../home-appearance';
import {
  CUSTOM_HERO,
  DEFAULT_CARD_STYLE,
  DEFAULT_HERO,
  isCardStyleId,
  isHeroChoice,
} from '../home-appearance';
import type { ColorScheme, ThemeId, UiStyle } from './palettes';
import { DEFAULT_THEME_ID, DEFAULT_UI_STYLE, THEME_PALETTES } from './palettes';

// ============================================================
// Store cấu hình giao diện: theme màu, chế độ sáng/tối, ngôn ngữ, thứ tự menu truy cập
// nhanh ở đáy màn hình, trang trí trang chủ (ảnh nền theo chế độ, kiểu thẻ tổng quan) và cỡ
// hiển thị (chữ tiêu đề, chữ nội dung, chiều cao thành phần).
// Cài đặt gắn với máy chứ không với tài khoản.
// Ghi thẳng xuống AsyncStorage sau mỗi lần đổi để mở lại app vẫn giữ nguyên.
// ============================================================

const STORAGE_KEY = '@unipark_app_settings';
/**
 * Tăng khi đổi giá trị mặc định cần áp lại cho máy đã cài.
 * v2: Liquid Glass thành phong cách mặc định - bản cũ luôn ghi 'hig' vào bộ nhớ ngay khi
 * người dùng đổi bất kỳ cài đặt nào, nên không phân biệt được "tự chọn" với "mặc định cũ".
 */
const SETTINGS_VERSION = 2;

export interface AppSettings {
  themeId: ThemeId;
  uiStyle: UiStyle;
  language: Language;
  /** Thứ tự tab ở thanh dưới; phần tử đầu luôn là Trang chủ. */
  tabs: TabKey[];
  /** Ảnh nền đầu trang chủ cho từng chế độ: id ảnh có sẵn hoặc 'custom'. */
  hero: Record<ColorScheme, HeroChoice>;
  /** URI ảnh người dùng tự tải lên cho từng chế độ (file trong thư mục tài liệu của app). */
  heroCustom: Record<ColorScheme, string | null>;
  cardStyle: CardStyleId;
  displaySize: DisplaySizePreset;
  /** Ba hệ số của mức Tuỳ chỉnh - giữ lại cả khi đang dùng mức có sẵn để quay lại không mất. */
  customSizes: DisplaySizes;
}

interface SettingsState extends AppSettings {
  /** false cho tới khi đọc xong AsyncStorage – tránh nháy theme mặc định. */
  isHydrated: boolean;
  hydrate: () => Promise<void>;
  setThemeId: (id: ThemeId) => void;
  setUiStyle: (style: UiStyle) => void;
  setLanguage: (language: Language) => void;
  setTabs: (tabs: TabKey[]) => void;
  setHero: (scheme: ColorScheme, choice: HeroChoice) => void;
  /** Đặt ảnh tự tải lên (null để xoá) - xoá thì quay về ảnh mặc định của chế độ đó. */
  setHeroCustom: (scheme: ColorScheme, uri: string | null) => void;
  setCardStyle: (style: CardStyleId) => void;
  setDisplaySize: (preset: DisplaySizePreset) => void;
  setCustomSize: (key: keyof DisplaySizes, value: number) => void;
  /** Thêm một màn vào cuối danh sách nếu còn chỗ. */
  addTab: (key: TabKey) => void;
  removeTab: (key: TabKey) => void;
  /** Đổi chỗ một tab với tab liền kề; Trang chủ không bị ảnh hưởng. */
  moveTab: (key: TabKey, direction: -1 | 1) => void;
  resetTabs: () => void;
}

const DEFAULTS: AppSettings = {
  themeId: DEFAULT_THEME_ID,
  uiStyle: DEFAULT_UI_STYLE,
  language: DEFAULT_LANGUAGE,
  tabs: DEFAULT_TABS,
  hero: DEFAULT_HERO,
  heroCustom: { light: null, dark: null },
  cardStyle: DEFAULT_CARD_STYLE,
  displaySize: DEFAULT_DISPLAY_SIZE,
  customSizes: DISPLAY_SIZE_PRESETS.medium,
};

/** Đọc lựa chọn ảnh nền đã lưu; 'custom' mà mất file thì về ảnh mặc định. */
function readHero(
  saved: Partial<AppSettings>
): Pick<AppSettings, 'hero' | 'heroCustom'> {
  const heroCustom = {
    light: typeof saved.heroCustom?.light === 'string' ? saved.heroCustom.light : null,
    dark: typeof saved.heroCustom?.dark === 'string' ? saved.heroCustom.dark : null,
  };
  const pick = (scheme: ColorScheme): HeroChoice => {
    const value = saved.hero?.[scheme];
    if (!isHeroChoice(scheme, value) || (value === CUSTOM_HERO && !heroCustom[scheme])) {
      return DEFAULT_HERO[scheme];
    }
    return value;
  };
  return { hero: { light: pick('light'), dark: pick('dark') }, heroCustom };
}

function persist(settings: AppSettings): void {
  AsyncStorage.setItem(
    STORAGE_KEY,
    JSON.stringify({ ...settings, version: SETTINGS_VERSION })
  ).catch(() => {});
}

export const useSettingsStore = create<SettingsState>((set, get) => ({
  ...DEFAULTS,
  isHydrated: false,

  hydrate: async () => {
    try {
      const raw = await AsyncStorage.getItem(STORAGE_KEY);
      const saved = raw
        ? (JSON.parse(raw) as Partial<AppSettings> & { version?: number })
        : {};
      const isOutdated = !!raw && saved.version !== SETTINGS_VERSION;
      const next: AppSettings = {
        themeId:
          saved.themeId && saved.themeId in THEME_PALETTES
            ? saved.themeId
            : DEFAULTS.themeId,
        // Bản cũ còn lưu 'hig' (phong cách đã bỏ, thay bằng chế độ tối) -> về mặc định.
        uiStyle:
          !isOutdated && (saved.uiStyle === 'dark' || saved.uiStyle === 'liquid-glass')
            ? saved.uiStyle
            : DEFAULTS.uiStyle,
        language: isSupportedLanguage(saved.language)
          ? saved.language
          : DEFAULTS.language,
        tabs: saved.tabs ? normalizeTabs(saved.tabs) : DEFAULTS.tabs,
        ...readHero(saved),
        cardStyle: isCardStyleId(saved.cardStyle) ? saved.cardStyle : DEFAULTS.cardStyle,
        displaySize: isDisplaySizePreset(saved.displaySize)
          ? saved.displaySize
          : DEFAULTS.displaySize,
        customSizes: {
          title: clampDisplayScale(saved.customSizes?.title),
          body: clampDisplayScale(saved.customSizes?.body),
          component: clampDisplayScale(saved.customSizes?.component),
        },
      };
      set(next);
      // Ghi lại ngay để lần mở sau không áp lại mặc định lên lựa chọn mới của người dùng.
      if (isOutdated) {
        persist(next);
      }
    } catch {
      set(DEFAULTS);
    } finally {
      set({ isHydrated: true });
    }
  },

  setThemeId: (themeId) => {
    set({ themeId });
    persist({ ...pickSettings(get()), themeId });
  },

  setUiStyle: (uiStyle) => {
    set({ uiStyle });
    persist({ ...pickSettings(get()), uiStyle });
  },

  setLanguage: (language) => {
    set({ language });
    persist({ ...pickSettings(get()), language });
  },

  setTabs: (tabs) => {
    const normalized = normalizeTabs(tabs);
    set({ tabs: normalized });
    persist({ ...pickSettings(get()), tabs: normalized });
  },

  setHero: (scheme, choice) => {
    const hero = { ...get().hero, [scheme]: choice };
    set({ hero });
    persist({ ...pickSettings(get()), hero });
  },

  setHeroCustom: (scheme, uri) => {
    const heroCustom = { ...get().heroCustom, [scheme]: uri };
    const hero = { ...get().hero, [scheme]: uri ? CUSTOM_HERO : DEFAULT_HERO[scheme] };
    set({ heroCustom, hero });
    persist({ ...pickSettings(get()), heroCustom, hero });
  },

  setCardStyle: (cardStyle) => {
    set({ cardStyle });
    persist({ ...pickSettings(get()), cardStyle });
  },

  setDisplaySize: (displaySize) => {
    // Lần đầu chuyển sang Tuỳ chỉnh thì bắt đầu từ đúng mức đang dùng, không nhảy về 100%.
    const current = get();
    const customSizes =
      displaySize === 'custom' && current.displaySize !== 'custom'
        ? resolveDisplaySizes(current.displaySize, current.customSizes)
        : current.customSizes;
    set({ displaySize, customSizes });
    persist({ ...pickSettings(get()), displaySize, customSizes });
  },

  setCustomSize: (key, value) => {
    const customSizes = { ...get().customSizes, [key]: clampDisplayScale(value) };
    set({ customSizes, displaySize: 'custom' });
    persist({ ...pickSettings(get()), customSizes, displaySize: 'custom' });
  },

  addTab: (key) => {
    const current = get().tabs;
    if (current.includes(key) || current.length >= MAX_QUICK_TABS) {
      return;
    }
    get().setTabs([...current, key]);
  },

  removeTab: (key) => {
    // Trang chủ là điểm neo của cả app nên không cho gỡ.
    if (key === 'Home') {
      return;
    }
    get().setTabs(get().tabs.filter((item) => item !== key));
  },

  moveTab: (key, direction) => {
    const current = [...get().tabs];
    const index = current.indexOf(key);
    const target = index + direction;
    // Chỉ số 0 dành riêng cho Trang chủ, mọi hoán đổi phải nằm sau nó.
    if (index < 1 || target < 1 || target >= current.length) {
      return;
    }
    [current[index], current[target]] = [current[target], current[index]];
    get().setTabs(current);
  },

  resetTabs: () => {
    get().setTabs(DEFAULT_TABS);
  },
}));

function pickSettings(state: SettingsState): AppSettings {
  return {
    themeId: state.themeId,
    uiStyle: state.uiStyle,
    language: state.language,
    tabs: state.tabs,
    hero: state.hero,
    heroCustom: state.heroCustom,
    cardStyle: state.cardStyle,
    displaySize: state.displaySize,
    customSizes: state.customSizes,
  };
}

/** Ba hệ số cỡ hiển thị đang áp dụng (Vừa = 1). */
export function useDisplaySizes(): DisplaySizes {
  const preset = useSettingsStore((s) => s.displaySize);
  const custom = useSettingsStore((s) => s.customSizes);
  return useMemo(() => resolveDisplaySizes(preset, custom), [preset, custom]);
}

export const selectThemeId = (s: SettingsState) => s.themeId;
export const selectUiStyle = (s: SettingsState) => s.uiStyle;
export const selectLanguage = (s: SettingsState) => s.language;
export const selectTabs = (s: SettingsState) => s.tabs;
