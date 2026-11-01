import React, { useCallback, useMemo, useState } from 'react';

import { useFocusEffect } from '@react-navigation/native';
import { useTranslation } from '../../../core/config/i18n';
import type { MainTabScreenProps } from '../../../core/navigation/navigation.types';
import { useAuthStore } from '../../../shared/store/auth.store';
import { useHasNfc } from '../../../shared/store/nfc.store';
import { useNotifications } from '../../notifications/hooks/use-notifications';
import { resolveNotificationTarget } from '../../notifications/libs/notification-routes';
import type { AppNotification } from '../../notifications/libs/notification.types';
import { NotificationCenter } from '../../notifications/ui/NotificationCenter';
import { useHomeData } from '../libs/use-home-data';
import { HomeView } from './HomeView';
import type { HomeActions, HomeViewProps } from './home.types';
import { showAlert } from '../../../shared/ui';

// ============================================================
// Trang chủ: dựng dữ liệu, hành động và trung tâm thông báo ở đây rồi truyền xuống,
// nên HomeView chỉ lo phần nhìn.
// ============================================================

export function HomeScreen({ navigation }: MainTabScreenProps<'Home'>) {
  const { t } = useTranslation();
  const user = useAuthStore((s) => s.user);
  const { data, isRefreshing, refresh } = useHomeData();
  const hasNfc = useHasNfc();

  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const {
    items,
    unreadCount,
    isLoading: isNotificationsLoading,
    markRead,
    markAllRead,
  } = useNotifications();

  // Lần làm mới đầu (có gọi /auth/me) đã xong chưa - trước đó thiếu hồ sơ thì chưa vội hiện tên dự phòng
  const [hasRefreshed, setHasRefreshed] = useState(false);

  useFocusEffect(
    useCallback(() => {
      void refresh().finally(() => setHasRefreshed(true));
    }, [refresh])
  );

  // null = hồ sơ còn đang tải: HomeView giữ chỗ tên thay vì hiện tạm "Sinh viên" rồi mới đổi
  const userName = user
    ? user.fullName?.trim() || user.email?.split('@')[0] || t('roles.student')
    : hasRefreshed
      ? t('roles.student')
      : null;

  const notifyComingSoon = useMemo(
    () => () => showAlert(t('common.notice'), t('common.comingSoon')),
    [t]
  );

  const actions: HomeActions = useMemo(
    () => ({
      onOpenWallet: () => navigation.navigate('Wallet'),
      onTopUp: () => navigation.navigate('Wallet'),
      onBuyPackage: () => navigation.navigate('Wallet'),
      onOpenSession: () => navigation.navigate('ParkingHistory'),
      onOpenReputation: () => navigation.navigate('Reputation'),
      onOpenVehicles: () => navigation.navigate('Vehicles'),
      onOpenProfile: () => navigation.navigate('Profile'),
      onOpenSettings: () => navigation.navigate('Settings'),
      onOpenNfc: hasNfc ? () => navigation.navigate('NfcGate') : undefined,
      onOpenNotifications: () => setNotificationsOpen(true),
      onCustomize: () => navigation.navigate('HomeCustomize'),
      onOpenRfid: () => navigation.navigate('RfidCards'),
      // Các mục chưa có màn hình/endpoint tương ứng ở Backend.
      onOpenZones: notifyComingSoon,
      onFindCar: notifyComingSoon,
    }),
    [hasNfc, navigation, notifyComingSoon]
  );

  // Chạm một thông báo: đánh dấu đã đọc rồi mở đúng màn như khi chạm thông báo đẩy.
  const openNotification = useCallback(
    (item: AppNotification) => {
      markRead(item.id);
      const target = resolveNotificationTarget(item.type, item.data);
      if (target.stack === 'MainTabs' && target.tab === 'Home') {
        return;
      }
      setNotificationsOpen(false);
      if (target.stack === 'MainTabs') {
        navigation.navigate(target.tab);
      } else if (target.stack === 'ParkingAlerts') {
        navigation.navigate('ParkingAlerts', target.params);
      } else {
        navigation.navigate(target.stack);
      }
    },
    [markRead, navigation]
  );

  const viewProps: HomeViewProps = {
    data,
    actions,
    isRefreshing,
    onRefresh: refresh,
    userName,
    unreadCount,
  };

  return (
    <>
      <HomeView {...viewProps} />

      <NotificationCenter
        visible={notificationsOpen}
        onClose={() => setNotificationsOpen(false)}
        items={items}
        unreadCount={unreadCount}
        isLoading={isNotificationsLoading}
        onMarkAllRead={markAllRead}
        onOpen={openNotification}
      />
    </>
  );
}
