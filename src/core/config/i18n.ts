import { useCallback } from 'react';
import en from './locales/en.json';
import vi from './locales/vi.json';
import { useSettingsStore } from './theme/settings.store';

// ============================================================
// i18n tối giản cho UniPark+ Mobile
// Nguồn chữ duy nhất: src/core/config/locales/{vi,en}.json
// Mọi chuỗi hiển thị cho người dùng đều phải đi qua t('<key>').
// ============================================================

export type Language = 'vi' | 'en';

export const DEFAULT_LANGUAGE: Language = 'vi';

export const LANGUAGE_OPTIONS: { id: Language; labelKey: string }[] = [
  { id: 'vi', labelKey: 'settings.language.vi' },
  { id: 'en', labelKey: 'settings.language.en' },
];

const RESOURCES: Record<Language, unknown> = { vi, en };

export type TranslateParams = Record<string, string | number>;

export function isSupportedLanguage(value: unknown): value is Language {
  return value === 'vi' || value === 'en';
}

/** Đọc giá trị lồng nhau theo key dạng 'auth.login.submit'. */
function resolve(source: unknown, key: string): string | undefined {
  const value = key
    .split('.')
    .reduce<unknown>(
      (acc, part) =>
        acc && typeof acc === 'object'
          ? (acc as Record<string, unknown>)[part]
          : undefined,
      source
    );
  return typeof value === 'string' ? value : undefined;
}

/** Thay {{name}} bằng giá trị tương ứng trong params. */
function interpolate(template: string, params?: TranslateParams): string {
  if (!params) {
    return template;
  }
  return template.replace(/\{\{(\w+)\}\}/g, (match, name: string) =>
    name in params ? String(params[name]) : match
  );
}

export function translate(
  language: Language,
  key: string,
  params?: TranslateParams
): string {
  const text =
    resolve(RESOURCES[language], key) ??
    resolve(RESOURCES[DEFAULT_LANGUAGE], key);

  if (text === undefined) {
    if (__DEV__) {
      console.warn(`[i18n] Thiếu key dịch: "${key}"`);
    }
    return key;
  }
  return interpolate(text, params);
}

export interface UseTranslationResult {
  t: (key: string, params?: TranslateParams) => string;
  language: Language;
  setLanguage: (language: Language) => void;
}

export function useTranslation(): UseTranslationResult {
  const language = useSettingsStore((s) => s.language);
  const setLanguage = useSettingsStore((s) => s.setLanguage);

  const t = useCallback(
    (key: string, params?: TranslateParams) => translate(language, key, params),
    [language]
  );

  return { t, language, setLanguage };
}

// ------------------------------------------------------------
// Định dạng số / ngày theo ngôn ngữ đang chọn
// ------------------------------------------------------------

const LOCALE_TAG: Record<Language, string> = { vi: 'vi-VN', en: 'en-US' };

export function formatNumber(value: number, language: Language): string {
  return new Intl.NumberFormat(LOCALE_TAG[language]).format(value);
}

/** 150000 -> "150.000 đ" (vi) / "150,000 đ" (en). */
export function formatCurrency(value: number, language: Language): string {
  return `${formatNumber(value, language)} ${translate(language, 'common.currency')}`;
}

export function formatSignedCurrency(value: number, language: Language): string {
  const sign = value > 0 ? '+' : value < 0 ? '−' : '';
  return `${sign}${formatCurrency(Math.abs(value), language)}`;
}

/** "Thứ Bảy, 6 tháng 9" (vi) / "Saturday, 6 September" (en). */
export function formatLongDate(date: Date, language: Language): string {
  return new Intl.DateTimeFormat(LOCALE_TAG[language], {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  }).format(date);
}

/** "08:15" theo định dạng 24 giờ của ngôn ngữ đang chọn. */
export function formatTime(date: Date, language: Language): string {
  return new Intl.DateTimeFormat(LOCALE_TAG[language], {
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).format(date);
}

/** "Thứ Tư" / "Wednesday". */
export function formatWeekday(date: Date, language: Language): string {
  return new Intl.DateTimeFormat(LOCALE_TAG[language], { weekday: 'long' }).format(date);
}

/** "07/10" (vi) / "10/07" (en) - ngày và tháng, không năm. */
export function formatDayMonth(date: Date, language: Language): string {
  return new Intl.DateTimeFormat(LOCALE_TAG[language], {
    day: '2-digit',
    month: '2-digit',
  }).format(date);
}

/** "Tháng 10" / "October"; khác năm hiện tại thì kèm năm. */
export function formatMonthLabel(date: Date, language: Language): string {
  const sameYear = date.getFullYear() === new Date().getFullYear();
  const text = new Intl.DateTimeFormat(LOCALE_TAG[language], {
    month: 'long',
    ...(sameYear ? {} : { year: 'numeric' }),
  }).format(date);
  return text.charAt(0).toUpperCase() + text.slice(1);
}

export function formatShortDate(date: Date, language: Language): string {
  return new Intl.DateTimeFormat(LOCALE_TAG[language], {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  }).format(date);
}

/** Chọn lời chào theo giờ trong ngày. */
export function greetingKey(date: Date = new Date()): string {
  const hour = date.getHours();
  if (hour < 12) return 'greeting.morning';
  if (hour < 18) return 'greeting.afternoon';
  return 'greeting.evening';
}
