import { create } from 'zustand';
import AsyncStorage from '@react-native-async-storage/async-storage';
import type { Language } from '../i18n';
import { DEFAULT_LANGUAGE, isSupportedLanguage } from '../i18n';
import type { ThemeId, UiStyle } from './palettes';
import { DEFAULT_THEME_ID, DEFAULT_UI_STYLE, THEME_PALETTES } from './palettes';

// ============================================================
// Store cấu hình giao diện: theme màu, phong cách trình bày, ngôn ngữ.
// Ghi thẳng xuống AsyncStorage sau mỗi lần đổi để mở lại app vẫn giữ nguyên.
// ============================================================

const STORAGE_KEY = '@unipark_app_settings';

export interface AppSettings {
  themeId: ThemeId;
  uiStyle: UiStyle;
  language: Language;
}

interface SettingsState extends AppSettings {
  /** false cho tới khi đọc xong AsyncStorage – tránh nháy theme mặc định. */
  isHydrated: boolean;
  hydrate: () => Promise<void>;
  setThemeId: (id: ThemeId) => void;
  setUiStyle: (style: UiStyle) => void;
  setLanguage: (language: Language) => void;
}

const DEFAULTS: AppSettings = {
  themeId: DEFAULT_THEME_ID,
  uiStyle: DEFAULT_UI_STYLE,
  language: DEFAULT_LANGUAGE,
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
}));

function pickSettings(state: SettingsState): AppSettings {
  return {
    themeId: state.themeId,
    uiStyle: state.uiStyle,
    language: state.language,
  };
}

export const selectThemeId = (s: SettingsState) => s.themeId;
export const selectUiStyle = (s: SettingsState) => s.uiStyle;
export const selectLanguage = (s: SettingsState) => s.language;
