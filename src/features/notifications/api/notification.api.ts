import { http } from '../../../shared/services/http.service';
import type { AppNotification } from '../libs/notification.types';

export interface RegisterFcmTokenDto {
  fcmToken: string;
  deviceName?: string;
  platform?: 'ANDROID' | 'IOS' | 'WEB';
}

export interface RemoveFcmTokenDto {
  fcmToken: string;
}

export interface ListNotificationsQueryDto {
  page?: number;
  limit?: number;
}

export interface MarkReadResponseDto {
  updatedCount: number;
  unreadCount: number;
}

export interface NotificationListResponseDto {
  items: AppNotification[];
  total: number;
  page: number;
  limit: number;
  unreadCount: number;
}

export const notificationApi = {
  registerFcmToken: async (data: RegisterFcmTokenDto) => {
    const res = await http.post<{ status: string }>('/notifications/fcm-token', data);
    return res.data;
  },

  removeFcmToken: async (data: RemoveFcmTokenDto) => {
    const res = await http.delete<{ removed: boolean }>('/notifications/fcm-token', { data });
    return res.data;
  },

  listMyNotifications: async (params?: ListNotificationsQueryDto) => {
    const res = await http.get<NotificationListResponseDto>('/notifications', { params });
    return res.data;
  },

  markAllAsRead: async () => {
    const res = await http.patch<MarkReadResponseDto>('/notifications/read-all');
    return res.data;
  },

  markAsRead: async (id: string) => {
    const res = await http.patch<MarkReadResponseDto>(`/notifications/${id}/read`);
    return res.data;
  },
};
