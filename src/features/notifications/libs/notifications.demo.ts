// ============================================================
// Thông báo mẫu cho trung tâm thông báo ở trang chủ.
//
// unipark-plus-core chưa có endpoint thông báo (không có bảng notification
// lẫn kênh push), nên danh sách này đóng vai nguồn dữ liệu tạm. Khi Backend
// bổ sung GET /notifications thì chỉ cần thay mảng này, giao diện giữ nguyên.
//
// Nội dung chữ nằm ở locale (home.notifications.items.*); ở đây chỉ giữ tham
// số nội suy để còn định dạng tiền theo ngôn ngữ đang chọn.
// ============================================================

export type NotificationKind =
  | 'gateIn'
  | 'lowBalance'
  | 'packageExpiring'
  | 'violation'
  | 'topupSuccess'
  | 'maintenance';

export type NotificationTone = 'info' | 'success' | 'warning' | 'danger';

export interface AppNotification {
  id: string;
  kind: NotificationKind;
  tone: NotificationTone;
  /** Bao nhiêu phút trước - đủ để dựng nhãn "2 giờ trước" mà không cần mốc thật. */
  minutesAgo: number;
  read: boolean;
  /** Tham số chữ thường, ghép thẳng vào câu. */
  textParams?: Record<string, string | number>;
  /** Tham số tiền tệ, được định dạng theo ngôn ngữ trước khi ghép. */
  moneyParams?: Record<string, number>;
}

export const DEMO_NOTIFICATIONS: AppNotification[] = [
  {
    id: 'notif-1',
    kind: 'gateIn',
    tone: 'success',
    minutesAgo: 4,
    read: false,
    textParams: { plate: '59F1-987.65', gate: 'GATE_IN_01', time: '08:15', slot: 'A-12' },
  },
  {
    id: 'notif-2',
    kind: 'lowBalance',
    tone: 'warning',
    minutesAgo: 52,
    read: false,
    textParams: { trips: 5 },
    moneyParams: { amount: 15000 },
  },
  {
    id: 'notif-3',
    kind: 'violation',
    tone: 'danger',
    minutesAgo: 190,
    read: false,
    textParams: { time: '14:20', points: -3 },
  },
  {
    id: 'notif-4',
    kind: 'packageExpiring',
    tone: 'warning',
    minutesAgo: 1_500,
    read: true,
    textParams: { days: 6 },
  },
  {
    id: 'notif-5',
    kind: 'topupSuccess',
    tone: 'success',
    minutesAgo: 2_880,
    read: true,
    moneyParams: { amount: 200000 },
  },
  {
    id: 'notif-6',
    kind: 'maintenance',
    tone: 'info',
    minutesAgo: 4_320,
    read: true,
  },
];
