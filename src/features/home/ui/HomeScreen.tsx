import React, { useMemo, useState } from 'react';
import { Alert } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { useTranslation } from '../../../core/config/i18n';
import { useSettingsStore } from '../../../core/config/theme';
import type { MainTabScreenProps } from '../../../core/navigation/navigation.types';
import { useAuthStore } from '../../../shared/store/auth.store';
import {
  NotificationCenter,
  useNotifications,
} from '../../notifications/ui/NotificationCenter';
import { useHomeData } from '../libs/use-home-data';
import { HomeHIG } from './HomeHIG';
import { HomeLiquidGlass } from './HomeLiquidGlass';
import type { HomeActions } from './home.types';

// ============================================================
// Chọn phong cách trang chủ theo cài đặt (mặc định HIG).
// Dữ liệu, hành động và trung tâm thông báo dựng ở đây rồi truyền xuống,
// nên hai bản hiển thị chỉ lo phần nhìn.
// ============================================================

export function HomeScreen({ navigation }: MainTabScreenProps<'Home'>) {
  const { t } = useTranslation();
  const uiStyle = useSettingsStore((s) => s.uiStyle);
  const user = useAuthStore((s) => s.user);
  const { data, isRefreshing, refresh } = useHomeData();

  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const { items, unreadCount, markAllRead, toggleRead } = useNotifications();

  useFocusEffect(
    React.useCallback(() => {
      void refresh();
    }, [refresh])
  );

  const userName =
    user?.fullName?.trim() || user?.email?.split('@')[0] || t('roles.student');
  const roleLabel = t(`roles.${user?.role ?? 'student'}`);

  const notifyComingSoon = useMemo(
    () => () => Alert.alert(t('common.notice'), t('common.comingSoon')),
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
      onOpenNfc: () => navigation.navigate('NfcGate'),
      onOpenNotifications: () => setNotificationsOpen(true),
      // Các mục chưa có màn hình/endpoint tương ứng ở Backend.
      onOpenZones: notifyComingSoon,
      onOpenRfid: notifyComingSoon,
      onFindCar: notifyComingSoon,
    }),
    [navigation, notifyComingSoon]
  );

  const viewProps = {
    data,
    actions,
    isRefreshing,
    onRefresh: refresh,
    userName,
    roleLabel,
    unreadCount,
  };

  return (
    <>
      {uiStyle === 'liquid-glass' ? (
        <HomeLiquidGlass {...viewProps} />
      ) : (
        <HomeHIG {...viewProps} />
      )}

      <NotificationCenter
        visible={notificationsOpen}
        onClose={() => setNotificationsOpen(false)}
        items={items}
        onMarkAllRead={markAllRead}
        onToggleRead={toggleRead}
      />
    </>
  );
}
