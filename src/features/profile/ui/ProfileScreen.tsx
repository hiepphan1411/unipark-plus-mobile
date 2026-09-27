import React, { useEffect, useState } from 'react';
import { Alert, Text, View } from 'react-native';
import { formatShortDate, useTranslation } from '../../../core/config/i18n';
import { IOS_COLORS, useTheme } from '../../../core/config/theme';
import type { MainTabScreenProps } from '../../../core/navigation/navigation.types';
import { parkingSessionService, vehicleService } from '../../../shared/services/parking.service';
import { useAuthStore } from '../../../shared/store/auth.store';
import { isoToBirthDate } from '../../../shared/utils/format.util';
import { DEMO_METRICS } from '../../home/libs/home.demo';
import {
  Appear,
  Avatar,
  Badge,
  BikeIcon,
  CalendarIcon,
  ClockIcon,
  CollapsibleScreen,
  Group,
  GroupTitle,
  IdCardIcon,
  ListRow,
  LockIcon,
  LogoutIcon,
  MailIcon,
  PhoneIcon,
  SettingsIcon,
  ShieldIcon,
  StatTile,
  TicketIcon,
  UserIcon,
  WalletIcon,
} from '../../../shared/ui';

// ============================================================
// Hồ sơ cá nhân: thẻ người dùng, số liệu hoạt động và lối tắt sang các màn
// liên quan. Màn này cũng nằm trong danh mục có thể gắn lên thanh dưới.
//
// Số lượt gửi xe trong tháng đếm từ lịch sử phiên (GET /vehicle-checkin/sessions/my-history);
// DEMO_METRICS chỉ còn dùng ở chế độ bỏ qua đăng nhập.
// ============================================================

export function ProfileScreen({ navigation }: MainTabScreenProps<'Profile'>) {
  const { t, language } = useTranslation();
  const { palette, isGlass } = useTheme();
  const { user, logout, isBypassMode } = useAuthStore();

  const [vehicleCount, setVehicleCount] = useState(0);
  const [tripsThisMonth, setTripsThisMonth] = useState(
    isBypassMode ? DEMO_METRICS.tripsThisMonth : 0
  );

  useEffect(() => {
    if (isBypassMode) {
      return;
    }
    void vehicleService
      .listMyVehicles()
      .then((list) => setVehicleCount(list.length))
      .catch(() => undefined);
    void parkingSessionService
      .listMyHistory(100)
      .then((sessions) => {
        const now = new Date();
        setTripsThisMonth(
          sessions.filter((item) => {
            const entry = new Date(item.entryTime);
            return (
              entry.getFullYear() === now.getFullYear() && entry.getMonth() === now.getMonth()
            );
          }).length
        );
      })
      .catch(() => undefined);
  }, [isBypassMode]);

  const displayName =
    user?.fullName?.trim() || user?.email?.split('@')[0] || t('roles.student');

  const notifyComingSoon = () => Alert.alert(t('common.notice'), t('common.comingSoon'));

  const handleLogout = () => {
    Alert.alert(
      t('settings.account.logoutConfirmTitle'),
      t('settings.account.logoutConfirmDesc'),
      [
        { text: t('common.cancel'), style: 'cancel' },
        {
          text: t('settings.account.logout'),
          style: 'destructive',
          onPress: () => {
            void logout();
          },
        },
      ]
    );
  };

  return (
    <CollapsibleScreen title={t('profile.title')} eyebrow={t('profile.subtitle')}>
      <View className="px-4">
        {/* Thẻ người dùng */}
        <Appear index={0}>
          <Group>
            <View className="flex-row items-center gap-4 p-4">
              <Avatar name={user?.fullName ?? user?.email} size={62} />
              <View className="min-w-0 flex-1">
                <Text
                  numberOfLines={1}
                  className={[
                    'text-[19px] font-bold tracking-tight',
                    isGlass ? 'text-white' : 'text-ios-label',
                  ].join(' ')}
                >
                  {displayName}
                </Text>
                <Text
                  numberOfLines={1}
                  className={[
                    'mt-[2px] text-[13px]',
                    isGlass ? 'text-white/55' : 'text-ios-secondary',
                  ].join(' ')}
                >
                  {user?.email ?? '—'}
                </Text>
                <View className="mt-[8px] flex-row gap-2">
                  <Badge label={t(`roles.${user?.role ?? 'student'}`)} />
                  {isBypassMode && <Badge label="BYPASS" tone="warning" />}
                </View>
              </View>
            </View>

            {!!user?.createdAt && (
              <View
                className={[
                  'border-t-[0.5px] px-4 py-[11px]',
                  isGlass ? 'border-white/[0.12]' : 'border-ios-separator',
                ].join(' ')}
              >
                <Text
                  className={[
                    'text-[12px]',
                    isGlass ? 'text-white/45' : 'text-ios-tertiary',
                  ].join(' ')}
                >
                  {t('profile.memberSince', {
                    date: formatShortDate(new Date(user.createdAt), language),
                  })}
                </Text>
              </View>
            )}
          </Group>
        </Appear>

        {/* Số liệu hoạt động */}
        <Appear index={1}>
          <View className="mt-3 flex-row gap-[10px]">
            <StatTile
              icon={<TicketIcon size={17} color={IOS_COLORS.orange} strokeWidth={2} />}
              value={tripsThisMonth}
              label={t('profile.stats.trips')}
              onPress={() => navigation.navigate('ParkingHistory')}
            />
            <StatTile
              icon={
                <ShieldIcon
                  size={17}
                  color={isGlass ? palette.primaryLight : palette.primary}
                  strokeWidth={2}
                />
              }
              value={user?.reputationPoint ?? 0}
              label={t('profile.stats.reputation')}
              tone="primary"
              onPress={() => navigation.navigate('Reputation')}
            />
            <StatTile
              icon={<BikeIcon size={17} color={IOS_COLORS.blue} strokeWidth={2} />}
              value={vehicleCount}
              label={t('profile.stats.vehicles')}
              onPress={() => navigation.navigate('Vehicles')}
            />
          </View>
        </Appear>

        {/* Hồ sơ */}
        <Appear index={2}>
          <GroupTitle>{t('profile.sections.account')}</GroupTitle>
          <Group>
            <ListRow
              tint={IOS_COLORS.blue}
              icon={<UserIcon size={17} color="#ffffff" strokeWidth={2.1} />}
              title={t('profile.fields.fullName')}
              value={user?.fullName ?? t('profile.fields.notProvided')}
              showChevron={false}
            />
            <ListRow
              tint={IOS_COLORS.indigo}
              icon={<MailIcon size={17} color="#ffffff" strokeWidth={2.1} />}
              title={t('profile.fields.email')}
              value={user?.email ?? '—'}
              showChevron={false}
            />
            <ListRow
              tint={IOS_COLORS.green}
              icon={<PhoneIcon size={17} color="#ffffff" strokeWidth={2.1} />}
              title={t('profile.fields.phone')}
              value={user?.phoneNumber ?? t('profile.fields.notProvided')}
              showChevron={false}
            />
            <ListRow
              tint={IOS_COLORS.orange}
              icon={<CalendarIcon size={17} color="#ffffff" strokeWidth={2.1} />}
              title={t('profile.fields.birthDate')}
              value={
                isoToBirthDate(user?.dateOfBirth ?? null) || t('profile.fields.notProvided')
              }
              showChevron={false}
            />
            <ListRow
              tint={IOS_COLORS.gray}
              icon={<IdCardIcon size={17} color="#ffffff" strokeWidth={2.1} />}
              title={t('profile.fields.studentId')}
              value={user?.userIdNumber ?? t('profile.fields.notProvided')}
              showChevron={false}
              last
            />
          </Group>
        </Appear>

        {/* Hoạt động */}
        <Appear index={3}>
          <GroupTitle>{t('profile.sections.activity')}</GroupTitle>
          <Group>
            <ListRow
              tint={IOS_COLORS.blue}
              icon={<ClockIcon size={17} color="#ffffff" strokeWidth={2.1} />}
              title={t('tabs.history')}
              onPress={() => navigation.navigate('ParkingHistory')}
            />
            <ListRow
              tint={palette.primary}
              icon={<WalletIcon size={17} color={palette.onPrimary} strokeWidth={2.1} />}
              title={t('tabs.wallet')}
              onPress={() => navigation.navigate('Wallet')}
            />
            <ListRow
              tint={IOS_COLORS.indigo}
              icon={<ShieldIcon size={17} color="#ffffff" strokeWidth={2.1} />}
              title={t('tabs.reputation')}
              onPress={() => navigation.navigate('Reputation')}
            />
            <ListRow
              tint={IOS_COLORS.green}
              icon={<BikeIcon size={17} color="#ffffff" strokeWidth={2.1} />}
              title={t('tabs.vehicles')}
              value={String(vehicleCount)}
              onPress={() => navigation.navigate('Vehicles')}
              last
            />
          </Group>
        </Appear>

        {/* Ứng dụng */}
        <Appear index={4}>
          <GroupTitle>{t('profile.sections.app')}</GroupTitle>
          <Group>
            <ListRow
              tint={IOS_COLORS.gray}
              icon={<SettingsIcon size={17} color="#ffffff" strokeWidth={2.1} />}
              title={t('settings.title')}
              onPress={() => navigation.navigate('Settings')}
            />
            <ListRow
              tint={IOS_COLORS.orange}
              icon={<LockIcon size={17} color="#ffffff" strokeWidth={2.1} />}
              title={t('settings.account.changePassword')}
              onPress={() => navigation.navigate('ChangePassword')}
            />
            <ListRow
              tint={IOS_COLORS.red}
              icon={<LogoutIcon size={17} color="#ffffff" strokeWidth={2.1} />}
              title={t('settings.account.logout')}
              destructive
              showChevron={false}
              onPress={handleLogout}
              last
            />
          </Group>
        </Appear>
      </View>
    </CollapsibleScreen>
  );
}
