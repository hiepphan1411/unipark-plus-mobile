import { io, Socket } from 'socket.io-client';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { getActiveBaseUrl } from '../constants/api.constants';
import { ACCESS_TOKEN_KEY } from './http.service';

/** Loại thông báo BE (notification.constants.ts) - chỉ liệt kê những loại app xử lý riêng. */
export type ServerNotificationType =
  | 'CHECKIN_SUCCESS'
  | 'CHECKOUT_SUCCESS'
  | 'PAYMENT_TOPUP_SUCCESS'
  | 'VIOLATION_DETECTED'
  | (string & {});

export interface ServerNotification {
  id: string;
  type: ServerNotificationType;
  title: string;
  body: string;
  data: Record<string, string> | null;
  isRead: boolean;
  createdAt: string;
}

export interface NotificationCreatedEvent {
  notification: ServerNotification;
  unreadCount: number;
}

/** Thông báo làm thay đổi thẻ "xe hiện tại" - nhận được là phải tải lại phiên đỗ. */
export const SESSION_NOTIFICATION_TYPES: readonly string[] = [
  'CHECKIN_SUCCESS',
  'CHECKOUT_SUCCESS',
];

// Server tự ngắt khi token hết hạn; chờ một nhịp để interceptor HTTP kịp refresh rồi nối lại
const RECONNECT_AFTER_AUTH_FAIL_MS = 5_000;

// ============================================================
// WebSocket /ws/notification (BE: notification/feature/notification.gateway.ts) - mở suốt phiên
// đăng nhập, khác /ws/wallet chỉ mở lúc chờ chuyển khoản. `auth` truyền dạng hàm để mỗi lần
// socket.io nối lại đều đọc access token mới nhất thay vì dùng mãi token lúc mở app.
// ============================================================
export function connectNotificationSocket(
  onNotification: (event: NotificationCreatedEvent) => void,
  onReconnect: () => void
): Socket {
  const socket = io(`${getActiveBaseUrl()}/ws/notification`, {
    auth: (cb) => {
      AsyncStorage.getItem(ACCESS_TOKEN_KEY)
        .then((token) => cb({ token }))
        .catch(() => cb({}));
    },
    transports: ['websocket'],
  });

  socket.on('notification:new', onNotification);

  // Mất kết nối rồi nối lại được thì có thể đã lỡ sự kiện - để màn hình tự tải lại
  socket.io.on('reconnect', onReconnect);

  socket.on('disconnect', (reason) => {
    // 'io server disconnect' = server chủ động ngắt (token hết hạn) - socket.io KHÔNG tự nối lại
    if (reason === 'io server disconnect') {
      setTimeout(() => {
        if (!socket.connected) {
          socket.connect();
        }
      }, RECONNECT_AFTER_AUTH_FAIL_MS);
    }
  });

  return socket;
}
