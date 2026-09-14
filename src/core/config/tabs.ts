// ============================================================
// Danh mục màn hình có thể gắn lên thanh truy cập nhanh ở đáy.
//
// File này cố ý chỉ chứa dữ liệu thuần (khoá, khoá dịch, tên icon) để cả
// settings.store lẫn RootNavigator và AppTabBar cùng đọc được mà không tạo
// vòng import. Việc ánh xạ khoá -> component nằm ở RootNavigator, ánh xạ
// khoá -> icon nằm ở AppTabBar.
// ============================================================

export type TabKey =
  | 'Home'
  | 'ParkingHistory'
  | 'Wallet'
  | 'Reputation'
  | 'Vehicles'
  | 'Profile';

export interface TabDefinition {
  key: TabKey;
  /** Khoá i18n của nhãn hiển thị dưới icon. */
  labelKey: string;
  /** Khoá i18n mô tả ngắn, dùng trong màn sắp xếp menu. */
  descriptionKey: string;
  iconKey: string;
  /** Trang chủ luôn đứng đầu và không cho gỡ. */
  locked?: boolean;
}

export const TAB_CATALOG: TabDefinition[] = [
  {
    key: 'Home',
    labelKey: 'tabs.home',
    descriptionKey: 'settings.quickAccess.items.home',
    iconKey: 'home',
    locked: true,
  },
  {
    key: 'ParkingHistory',
    labelKey: 'tabs.history',
    descriptionKey: 'settings.quickAccess.items.history',
    iconKey: 'clock',
  },
  {
    key: 'Wallet',
    labelKey: 'tabs.wallet',
    descriptionKey: 'settings.quickAccess.items.wallet',
    iconKey: 'wallet',
  },
  {
    key: 'Reputation',
    labelKey: 'tabs.reputation',
    descriptionKey: 'settings.quickAccess.items.reputation',
    iconKey: 'shield',
  },
  {
    key: 'Vehicles',
    labelKey: 'tabs.vehicles',
    descriptionKey: 'settings.quickAccess.items.vehicles',
    iconKey: 'bike',
  },
  {
    key: 'Profile',
    labelKey: 'tabs.profile',
    descriptionKey: 'settings.quickAccess.items.profile',
    iconKey: 'user',
  },
];

/** Bốn ô: hai bên trái và hai bên phải nút quét NFC ở giữa. */
export const MAX_QUICK_TABS = 4;

export const DEFAULT_TABS: TabKey[] = ['Home', 'ParkingHistory', 'Wallet', 'Reputation'];

export function findTab(key: TabKey): TabDefinition | undefined {
  return TAB_CATALOG.find((item) => item.key === key);
}

/**
 * Chuẩn hoá danh sách tab đọc từ bộ nhớ: bỏ khoá lạ, bỏ trùng, luôn ghim
 * Trang chủ ở đầu và cắt về đúng số ô cho phép.
 */
export function normalizeTabs(value: unknown): TabKey[] {
  const catalogKeys = TAB_CATALOG.map((item) => item.key);
  const raw = Array.isArray(value) ? value : [];

  const cleaned = raw.filter(
    (key, index): key is TabKey =>
      typeof key === 'string' &&
      catalogKeys.includes(key as TabKey) &&
      raw.indexOf(key) === index &&
      key !== 'Home'
  );

  return ['Home', ...cleaned].slice(0, MAX_QUICK_TABS) as TabKey[];
}
