import { useCallback, useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useTranslation } from '../../../core/config/i18n';
import { useAuthStore } from '../../../shared/store/auth.store';
import { notificationApi } from '../api/notification.api';
import type { NotificationListResponseDto } from '../api/notification.api';
import { buildDemoNotifications } from '../libs/notifications.demo';
import type { AppNotification } from '../libs/notification.types';

// ============================================================
// Danh sách thông báo + đánh dấu đã đọc, dùng chung cho trang chủ (chuông) và bảng thông báo.
//
// Đánh dấu đã đọc cập nhật cache ngay (lạc quan) rồi mới gọi API: chấm chưa đọc và số trên
// chuông đổi tức thì, API lỗi thì trả lại như cũ. use-realtime-sync vẫn invalidate cùng
// queryKey khi có thông báo mới qua WebSocket/push.
// ============================================================

export const NOTIFICATIONS_QUERY_KEY = ['notifications'] as const;
const PAGE_LIMIT = 50;

type NotificationCache = NotificationListResponseDto | undefined;

function markItems(cache: NotificationCache, ids: 'all' | string): NotificationCache {
  if (!cache) {
    return cache;
  }
  let changed = 0;
  const items = cache.items.map((item) => {
    if (!item.isRead && (ids === 'all' || item.id === ids)) {
      changed += 1;
      return { ...item, isRead: true };
    }
    return item;
  });
  return {
    ...cache,
    items,
    unreadCount: ids === 'all' ? 0 : Math.max(0, cache.unreadCount - changed),
  };
}

export function useNotifications() {
  const { t, language } = useTranslation();
  const queryClient = useQueryClient();
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const isBypassMode = useAuthStore((s) => s.isBypassMode);

  const { data, isLoading } = useQuery({
    queryKey: NOTIFICATIONS_QUERY_KEY,
    queryFn: () => notificationApi.listMyNotifications({ page: 1, limit: PAGE_LIMIT }),
    enabled: isAuthenticated && !isBypassMode,
  });

  // Chế độ bypass không có Backend: dùng thông báo mẫu, trạng thái đã đọc giữ trong bộ nhớ.
  const [demoBaseTime] = useState(() => Date.now());
  const [demoReadIds, setDemoReadIds] = useState<ReadonlySet<string>>(new Set());
  const demoItems = useMemo(
    () =>
      isBypassMode
        ? buildDemoNotifications(t, language, demoBaseTime).map((item) =>
            demoReadIds.has(item.id) ? { ...item, isRead: true } : item
          )
        : [],
    [isBypassMode, t, language, demoBaseTime, demoReadIds]
  );

  const markOne = useMutation({
    mutationFn: (id: string) => notificationApi.markAsRead(id),
    onMutate: async (id) => {
      await queryClient.cancelQueries({ queryKey: NOTIFICATIONS_QUERY_KEY });
      const previous = queryClient.getQueryData<NotificationListResponseDto>(
        NOTIFICATIONS_QUERY_KEY
      );
      queryClient.setQueryData<NotificationCache>(NOTIFICATIONS_QUERY_KEY, (cache) =>
        markItems(cache, id)
      );
      return { previous };
    },
    onError: (_error, _id, context) => {
      queryClient.setQueryData(NOTIFICATIONS_QUERY_KEY, context?.previous);
    },
    onSuccess: (result) => {
      // Badge lấy đúng số của Backend (tính cả thông báo nằm ngoài trang đang tải).
      queryClient.setQueryData<NotificationCache>(NOTIFICATIONS_QUERY_KEY, (cache) =>
        cache ? { ...cache, unreadCount: result.unreadCount } : cache
      );
    },
  });

  const markAll = useMutation({
    mutationFn: () => notificationApi.markAllAsRead(),
    onMutate: async () => {
      await queryClient.cancelQueries({ queryKey: NOTIFICATIONS_QUERY_KEY });
      const previous = queryClient.getQueryData<NotificationListResponseDto>(
        NOTIFICATIONS_QUERY_KEY
      );
      queryClient.setQueryData<NotificationCache>(NOTIFICATIONS_QUERY_KEY, (cache) =>
        markItems(cache, 'all')
      );
      return { previous };
    },
    onError: (_error, _vars, context) => {
      queryClient.setQueryData(NOTIFICATIONS_QUERY_KEY, context?.previous);
    },
  });

  const items: AppNotification[] = isBypassMode ? demoItems : (data?.items ?? []);
  const unreadCount = isBypassMode
    ? demoItems.filter((item) => !item.isRead).length
    : (data?.unreadCount ?? 0);

  const { mutate: markOneMutate } = markOne;
  const { mutate: markAllMutate } = markAll;

  const markRead = useCallback(
    (id: string) => {
      if (isBypassMode) {
        setDemoReadIds((current) => new Set(current).add(id));
        return;
      }
      const target = queryClient
        .getQueryData<NotificationListResponseDto>(NOTIFICATIONS_QUERY_KEY)
        ?.items.find((item) => item.id === id);
      if (target && !target.isRead) {
        markOneMutate(id);
      }
    },
    [isBypassMode, markOneMutate, queryClient]
  );

  const markAllRead = useCallback(() => {
    if (isBypassMode) {
      setDemoReadIds(new Set(demoItems.map((item) => item.id)));
      return;
    }
    markAllMutate();
  }, [isBypassMode, demoItems, markAllMutate]);

  return {
    items,
    unreadCount,
    // Lần tải đầu: bảng thông báo giữ chỗ thay vì báo "chưa có thông báo"
    isLoading: !isBypassMode && isLoading,
    markRead,
    markAllRead,
  };
}
