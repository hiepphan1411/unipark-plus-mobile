import type { MainTabParamList, RootStackParamList } from '../../../core/navigation/navigation.types';

export type NotificationTarget =
  | { stack: 'MainTabs'; tab: keyof MainTabParamList }
  | { stack: Exclude<keyof RootStackParamList, 'MainTabs' | 'Checkout'> };

// ============================================================
// Loại thông báo BE (notification.constants.ts) -> màn cần mở khi người dùng chạm vào.
// Loại chưa biết (BE thêm sau) thì về trang chủ thay vì không làm gì.
// ============================================================
const TARGETS: Record<string, NotificationTarget> = {
  CHECKIN_SUCCESS: { stack: 'MainTabs', tab: 'Home' },
  // Lấy xe xong có thể phát sinh nợ phí - Lịch sử là nơi xem và trả
  CHECKOUT_SUCCESS: { stack: 'MainTabs', tab: 'ParkingHistory' },
  PAYMENT_TOPUP_SUCCESS: { stack: 'MainTabs', tab: 'Wallet' },
  PAYMENT_BALANCE_LOW: { stack: 'MainTabs', tab: 'Wallet' },
  PACKAGE_EXPIRING: { stack: 'MainTabs', tab: 'Wallet' },
  PACKAGE_EXPIRED: { stack: 'MainTabs', tab: 'Wallet' },
  PACKAGE_RENEWED: { stack: 'MainTabs', tab: 'Wallet' },
  PACKAGE_CANCELLED: { stack: 'MainTabs', tab: 'Wallet' },
  VIOLATION_DETECTED: { stack: 'MainTabs', tab: 'Reputation' },
  VIOLATION_COMPLAINT_RESOLVED: { stack: 'MainTabs', tab: 'Reputation' },
  NEW_DEVICE_LOGIN: { stack: 'TrustedDevices' },
  RFID_CARD_REQUEST_UPDATED: { stack: 'RfidCards' },
};

const FALLBACK: NotificationTarget = { stack: 'MainTabs', tab: 'Home' };

export function resolveNotificationTarget(type: unknown): NotificationTarget {
  return (typeof type === 'string' && TARGETS[type]) || FALLBACK;
}
