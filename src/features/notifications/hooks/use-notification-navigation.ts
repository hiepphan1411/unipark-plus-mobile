import { useEffect, useRef } from 'react';
import * as Notifications from 'expo-notifications';
import { navigationRef } from '../../../core/navigation/navigation-ref';
import { useAuthStore } from '../../../shared/store/auth.store';
import { resolveNotificationTarget, type NotificationTarget } from '../libs/notification-routes';

function navigate(target: NotificationTarget): void {
  if (target.stack === 'MainTabs') {
    navigationRef.navigate('MainTabs', { screen: target.tab });
  } else if (target.stack === 'ParkingAlerts') {
    navigationRef.navigate('ParkingAlerts', target.params);
  } else {
    navigationRef.navigate(target.stack);
  }
}

// Stack đăng nhập chưa có MainTabs - chuyển màn lúc này sẽ bị bỏ qua
function canNavigate(): boolean {
  return navigationRef.isReady() && !!navigationRef.getRootState()?.routeNames.includes('MainTabs');
}

// ============================================================
// Chạm vào thông báo đẩy -> mở đúng màn. useLastNotificationResponse bắt được cả lúc app đang
// tắt hẳn và được mở lên từ thông báo. Khi đó có thể chưa khôi phục xong phiên đăng nhập nên
// giữ lại đích đến, đợi cây điều hướng có MainTabs rồi mới chuyển.
// ============================================================
export function useNotificationNavigation(navReady: boolean) {
  const response = Notifications.useLastNotificationResponse();
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const pending = useRef<NotificationTarget | null>(null);

  useEffect(() => {
    if (
      !response ||
      response.actionIdentifier !== Notifications.DEFAULT_ACTION_IDENTIFIER
    ) {
      return;
    }
    const data = response.notification.request.content.data;
    pending.current = resolveNotificationTarget(data?.type, data);
    // Xoá để lần mở app sau không bị kéo về màn này lần nữa
    Notifications.clearLastNotificationResponse();
  }, [response]);

  useEffect(() => {
    if (!navReady || !isAuthenticated) {
      return;
    }
    const flush = () => {
      if (pending.current && canNavigate()) {
        const target = pending.current;
        pending.current = null;
        navigate(target);
      }
    };
    flush();
    // MainTabs có thể mount chậm 1 nhịp sau khi vừa đăng nhập - thử lại khi cây điều hướng đổi
    return navigationRef.addListener('state', flush);
  }, [navReady, isAuthenticated, response]);
}
