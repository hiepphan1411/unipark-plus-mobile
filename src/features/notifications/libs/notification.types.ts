// ============================================================
// Thông báo in-app, khớp đúng NotificationResponseDto của unipark-plus-core
// (GET /notifications): Backend đã soạn sẵn tiêu đề và nội dung tiếng Việt, app chỉ hiển thị.
//
// Lỗi cũ "home.notifications.items.undefined.body": màn hình đọc `kind`/`read`/`minutesAgo`
// của dữ liệu mẫu trong khi API trả `type`/`isRead`/`createdAt`, nên khoá dịch thiếu `kind`
// và mọi thông báo luôn bị coi là chưa đọc.
// ============================================================

export interface AppNotification {
  id: string;
  /** NotificationType của Backend (CHECKIN_SUCCESS, PAYMENT_BALANCE_LOW…). */
  type: string;
  title: string;
  body: string;
  /** Dữ liệu điều hướng kèm theo (sessionId, violationId…). */
  data: Record<string, string> | null;
  isRead: boolean;
  /** ISO 8601. */
  createdAt: string;
}

export type NotificationTone = 'info' | 'success' | 'warning' | 'danger';

const TONE_BY_TYPE: Record<string, NotificationTone> = {
  CHECKIN_SUCCESS: 'success',
  CHECKOUT_SUCCESS: 'success',
  PAYMENT_TOPUP_SUCCESS: 'success',
  PACKAGE_RENEWED: 'success',
  PACKAGE_CANCELLED: 'info',
  VIOLATION_COMPLAINT_RESOLVED: 'info',
  PAYMENT_BALANCE_LOW: 'warning',
  PACKAGE_EXPIRING: 'warning',
  PACKAGE_EXPIRED: 'warning',
  NEW_DEVICE_LOGIN: 'warning',
  RFID_CARD_REQUEST_UPDATED: 'info',
  VIOLATION_DETECTED: 'danger',
  PARKING_ALIGNMENT_WARNING: 'warning',
  PARKING_ALIGNMENT_RESOLVED: 'success',
};

/** Loại chưa biết (Backend thêm sau) thì hiển thị như thông báo thường. */
export function notificationTone(type: string): NotificationTone {
  return TONE_BY_TYPE[type] ?? 'info';
}
