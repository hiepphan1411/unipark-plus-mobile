// ============================================================
// Thông báo mẫu cho chế độ bỏ qua đăng nhập (isBypassMode) - chạy thật thì lấy từ
// GET /notifications (xem use-notifications.ts).
//
// Nội dung chữ nằm ở locale (home.notifications.items.*) để đổi ngôn ngữ vẫn đúng; ở đây chỉ
// giữ tham số nội suy, rồi buildDemoNotifications dựng ra đúng dạng dữ liệu của API.
// ============================================================

import { formatCurrency } from '../../../core/config/i18n';
import type { Language, TranslateParams } from '../../../core/config/i18n';
import type { AppNotification } from './notification.types';

type DemoKind =
  | 'gateIn'
  | 'lowBalance'
  | 'packageExpiring'
  | 'violation'
  | 'topupSuccess'
  | 'maintenance';

/** Loại thông báo của Backend tương ứng với từng mẫu - để chạm vào mở đúng màn như bản thật. */
const DEMO_TYPE: Record<DemoKind, string> = {
  gateIn: 'CHECKIN_SUCCESS',
  lowBalance: 'PAYMENT_BALANCE_LOW',
  packageExpiring: 'PACKAGE_EXPIRING',
  violation: 'VIOLATION_DETECTED',
  topupSuccess: 'PAYMENT_TOPUP_SUCCESS',
  maintenance: 'SYSTEM_ANNOUNCEMENT',
};

interface DemoNotification {
  id: string;
  kind: DemoKind;
  minutesAgo: number;
  read: boolean;
  /** Tham số chữ thường, ghép thẳng vào câu. */
  textParams?: Record<string, string | number>;
  /** Tham số tiền tệ, được định dạng theo ngôn ngữ trước khi ghép. */
  moneyParams?: Record<string, number>;
}

const DEMO_NOTIFICATIONS: DemoNotification[] = [
  {
    id: 'notif-1',
    kind: 'gateIn',
    minutesAgo: 4,
    read: false,
    textParams: { plate: '59F1-987.65', gate: 'GATE_IN_01', time: '08:15', slot: 'A-12' },
  },
  {
    id: 'notif-2',
    kind: 'lowBalance',
    minutesAgo: 52,
    read: false,
    textParams: { trips: 5 },
    moneyParams: { amount: 15000 },
  },
  {
    id: 'notif-3',
    kind: 'violation',
    minutesAgo: 190,
    read: false,
    textParams: { time: '14:20', points: -3 },
  },
  {
    id: 'notif-4',
    kind: 'packageExpiring',
    minutesAgo: 1_500,
    read: true,
    textParams: { days: 6 },
  },
  {
    id: 'notif-5',
    kind: 'topupSuccess',
    minutesAgo: 2_880,
    read: true,
    moneyParams: { amount: 200000 },
  },
  {
    id: 'notif-6',
    kind: 'maintenance',
    minutesAgo: 4_320,
    read: true,
  },
];

export function buildDemoNotifications(
  t: (key: string, params?: TranslateParams) => string,
  language: Language,
  now: number
): AppNotification[] {
  return DEMO_NOTIFICATIONS.map((item) => {
    const money = Object.fromEntries(
      Object.entries(item.moneyParams ?? {}).map(([key, value]) => [
        key,
        formatCurrency(value, language),
      ])
    );
    const params = { ...item.textParams, ...money };
    return {
      id: item.id,
      type: DEMO_TYPE[item.kind],
      title: t(`home.notifications.items.${item.kind}.title`, params),
      body: t(`home.notifications.items.${item.kind}.body`, params),
      data: null,
      isRead: item.read,
      createdAt: new Date(now - item.minutesAgo * 60_000).toISOString(),
    };
  });
}
