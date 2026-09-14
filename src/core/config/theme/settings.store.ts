import { create } from 'zustand';
import AsyncStorage from '@react-native-async-storage/async-storage';
import type { Language } from '../i18n';
import { DEFAULT_LANGUAGE, isSupportedLanguage } from '../i18n';
import type { TabKey } from '../tabs';
import { DEFAULT_TABS, MAX_QUICK_TABS, normalizeTabs } from '../tabs';
import type { ThemeId, UiStyle } from './palettes';
import { DEFAULT_THEME_ID, DEFAULT_UI_STYLE, THEME_PALETTES } from './palettes';

// ============================================================
// Store cấu hình giao diện: theme màu, phong cách trình bày, ngôn ngữ và
// thứ tự menu truy cập nhanh ở đáy màn hình.
// Ghi thẳng xuống AsyncStorage sau mỗi lần đổi để mở lại app vẫn giữ nguyên.
// ============================================================

const STORAGE_KEY = '@unipark_app_settings';

export interface AppSettings {
  themeId: ThemeId;
  uiStyle: UiStyle;
  language: Language;
  /** Thứ tự tab ở thanh dưới; phần tử đầu luôn là Trang chủ. */
  tabs: TabKey[];
}

interface SettingsState extends AppSettings {
  /** false cho tới khi đọc xong AsyncStorage – tránh nháy theme mặc định. */
  isHydrated: boolean;
  hydrate: () => Promise<void>;
  setThemeId: (id: ThemeId) => void;
  setUiStyle: (style: UiStyle) => void;
  setLanguage: (language: Language) => void;
  setTabs: (tabs: TabKey[]) => void;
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
};

function persist(settings: AppSettings): void {
  AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(settings)).catch(() => {});
}

export const useSettingsStore = create<SettingsState>((set, get) => ({
  ...DEFAULTS,
  isHydrated: false,

  hydrate: async () => {
    try {
      const raw = await AsyncStorage.getItem(STORAGE_KEY);
      const saved = raw ? (JSON.parse(raw) as Partial<AppSettings>) : {};
      set({
        themeId:
          saved.themeId && saved.themeId in THEME_PALETTES
            ? saved.themeId
            : DEFAULTS.themeId,
        uiStyle:
          saved.uiStyle === 'hig' || saved.uiStyle === 'liquid-glass'
            ? saved.uiStyle
            : DEFAULTS.uiStyle,
        language: isSupportedLanguage(saved.language)
          ? saved.language
          : DEFAULTS.language,
        tabs: saved.tabs ? normalizeTabs(saved.tabs) : DEFAULTS.tabs,
      });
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
  };
}

export const selectThemeId = (s: SettingsState) => s.themeId;
export const selectUiStyle = (s: SettingsState) => s.uiStyle;
export const selectLanguage = (s: SettingsState) => s.language;
export const selectTabs = (s: SettingsState) => s.tabs;
