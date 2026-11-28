import { useEffect } from 'react';
import { Platform } from 'react-native';
import { useQueryClient } from '@tanstack/react-query';
import * as Notifications from 'expo-notifications';
import { useAuthStore } from '../store/auth.store';
import { useRealtimeStore } from '../store/realtime.store';
import {
  connectNotificationSocket,
  SESSION_NOTIFICATION_TYPES,
} from '../services/notification-socket.service';

export function useRealtimeSync() {
  const queryClient = useQueryClient();
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const isBypassMode = useAuthStore((s) => s.isBypassMode);
  const bumpSession = useRealtimeStore((s) => s.bumpSession);

  useEffect(() => {
    if (!isAuthenticated || isBypassMode) {
      return;
    }

    const refreshAll = () => {
      void queryClient.invalidateQueries({ queryKey: ['notifications'] });
      bumpSession();
    };

    const socket = connectNotificationSocket(({ notification }) => {
      void queryClient.invalidateQueries({ queryKey: ['notifications'] });
      if (SESSION_NOTIFICATION_TYPES.includes(notification.type)) {
        bumpSession();
      }
    }, refreshAll);

    // Web không có push FCM - chỉ dựa vào WebSocket.
    const pushSubscription =
      Platform.OS === 'web'
        ? null
        : Notifications.addNotificationReceivedListener((received) => {
            const type = received.request.content.data?.type;
            if (typeof type === 'string' && SESSION_NOTIFICATION_TYPES.includes(type)) {
              refreshAll();
            }
          });

    return () => {
      pushSubscription?.remove();
      socket.disconnect();
    };
  }, [isAuthenticated, isBypassMode, queryClient, bumpSession]);
}
