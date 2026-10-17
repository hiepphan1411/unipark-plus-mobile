import React, { useEffect, useState } from 'react';
import { Image, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { formatShortDate, useTranslation } from '../../../core/config/i18n';
import { useTheme, withAlpha } from '../../../core/config/theme';
import type { MainTabScreenProps } from '../../../core/navigation/navigation.types';
import { useHeroImage } from '../../../shared/hooks/use-hero-image';
import { parkingSessionService, vehicleService } from '../../../shared/services/parking.service';
import { useAuthStore } from '../../../shared/store/auth.store';
import { isoToBirthDate } from '../../../shared/utils/format.util';
import { DEMO_METRICS } from '../../home/libs/home.demo';
import {
  Appear,
  Badge,
  CollapsibleScreen,
  Group,
  GroupTitle,
  ListRow,
  Metric,
  Separator,
  showAlert,
  Text,
  VerticalDivider,
} from '../../../shared/ui';
import { AvatarEditor } from './components/AvatarEditor';

// ============================================================
// Hồ sơ cá nhân: thẻ người dùng (ảnh bìa phong cảnh, ảnh đại diện đổi được) kèm số liệu
// hoạt động, thông tin hồ sơ và vài lối tắt ứng dụng. Màn này cũng nằm trong danh mục có thể
// gắn lên thanh dưới.
//
// Số lượt gửi xe trong tháng đếm từ lịch sử phiên (GET /vehicle-checkin/sessions/my-history);
// DEMO_METRICS chỉ còn dùng ở chế độ bỏ qua đăng nhập.
// ============================================================

export function ProfileScreen({ navigation }: MainTabScreenProps<'Profile'>) {
  const { t, language } = useTranslation();
  const { user, logout, isBypassMode } = useAuthStore();
  const { ios } = useTheme();
  const hero = useHeroImage();

  const [vehicleCount, setVehicleCount] = useState(0);
  const [tripsThisMonth, setTripsThisMonth] = useState(
    isBypassMode ? DEMO_METRICS.tripsThisMonth : 0
  );
  // Hai số đếm chưa về thì giữ chỗ, không hiện 0 rồi mới nhảy sang số thật
  const [isStatsLoading, setIsStatsLoading] = useState(!isBypassMode);

  useEffect(() => {
    if (isBypassMode) {
      return;
    }
    void Promise.allSettled([
      vehicleService.listMyVehicles().then((list) => setVehicleCount(list.length)),
      parkingSessionService.listMyHistory(100).then((sessions) => {
        const now = new Date();
        setTripsThisMonth(
          sessions.filter((item) => {
            const entry = new Date(item.entryTime);
            return (
              entry.getFullYear() === now.getFullYear() && entry.getMonth() === now.getMonth()
            );
          }).length
        );
      }),
    ]).then(() => setIsStatsLoading(false));
  }, [isBypassMode]);

  const displayName =
    user?.fullName?.trim() || user?.email?.split('@')[0] || t('roles.student');

  const handleLogout = () => {
    showAlert(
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

  const notProvided = t('profile.fields.notProvided');

  return (
    <CollapsibleScreen title={t('profile.title')} eyebrow={t('profile.subtitle')}>
      <View className="px-4">
        {/* Thẻ người dùng: ảnh bìa + avatar đè lên mép ảnh */}
        <Appear index={0}>
          <Group>
            <View style={{ height: COVER_HEIGHT }}>
              <Image
                source={hero.image}
                resizeMode="cover"
                style={{ width: '100%', height: '100%' }}
                accessibilityIgnoresInvertColors
              />
              {/* Hoà mép dưới ảnh vào màu thẻ để avatar và tên không bị gờ */}
              <LinearGradient
                colors={[withAlpha(ios.card, 0), ios.card]}
                style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: '55%' }}
              />
            </View>
            <View style={{ marginTop: -AVATAR_SIZE / 2 }} className="items-center px-5 pb-5">
              <AvatarEditor size={AVATAR_SIZE} />
              <Text
                numberOfLines={1}
                className="mt-3 text-[22px] font-bold tracking-tight text-ios-label"
              >
                {displayName}
              </Text>
              <Text numberOfLines={1} className="mt-[2px] text-[15px] text-ios-secondary">
                {t(`roles.${user?.role ?? 'student'}`)}
              </Text>
              {isBypassMode && (
                <View className="mt-3">
                  <Badge label={t('profile.bypassBadge')} tone="warning" />
                </View>
              )}
            </View>

            <Separator inset={0} />
            {/* Số liệu hoạt động - chạm từng cột để mở màn tương ứng */}
            <View className="flex-row py-4">
              <Metric
                value={tripsThisMonth}
                label={t('profile.stats.trips')}
                onPress={() => navigation.navigate('ParkingHistory')}
                isLoading={isStatsLoading}
              />
              <VerticalDivider className="my-1" />
              <Metric
                value={user?.reputationPoint ?? 0}
                label={t('profile.stats.reputation')}
                onPress={() => navigation.navigate('Reputation')}
              />
              <VerticalDivider className="my-1" />
              <Metric
                value={vehicleCount}
                label={t('profile.stats.vehicles')}
                onPress={() => navigation.navigate('Vehicles')}
                isLoading={isStatsLoading}
              />
            </View>
          </Group>
        </Appear>

        {/* Hồ sơ: nhãn nhỏ ở trên, giá trị ở dưới - email dài vẫn đọc trọn */}
        <Appear index={1}>
          <GroupTitle>{t('profile.sections.account')}</GroupTitle>
          <Group>
            <InfoRow label={t('profile.fields.fullName')} value={user?.fullName ?? notProvided} />
            <InfoRow label={t('profile.fields.email')} value={user?.email ?? notProvided} />
            <InfoRow label={t('profile.fields.phone')} value={user?.phoneNumber ?? notProvided} />
            <InfoRow
              label={t('profile.fields.birthDate')}
              value={isoToBirthDate(user?.dateOfBirth ?? null) || notProvided}
            />
            <InfoRow
              label={t('profile.fields.studentId')}
              value={user?.userIdNumber ?? notProvided}
              last
            />
          </Group>
          {!!user?.createdAt && (
            <Text className="mx-4 mt-2 text-[13px] text-ios-secondary">
              {t('profile.memberSince', {
                date: formatShortDate(new Date(user.createdAt), language),
              })}
            </Text>
          )}
        </Appear>

        {/* Ứng dụng */}
        <Appear index={2}>
          <GroupTitle>{t('profile.sections.app')}</GroupTitle>
          <Group>
            <ListRow
              title={t('tabs.vehicles')}
              value={String(vehicleCount)}
              onPress={() => navigation.navigate('Vehicles')}
            />
            <ListRow title={t('rfidCard.title')} onPress={() => navigation.navigate('RfidCards')} />
            <ListRow title={t('settings.title')} onPress={() => navigation.navigate('Settings')} />
            <ListRow
              title={t('settings.account.changePassword')}
              onPress={() => navigation.navigate('ChangePassword')}
              last
            />
          </Group>

          <View className="mt-6">
            <Group>
              <ListRow
                title={t('settings.account.logout')}
                destructive
                centered
                onPress={handleLogout}
                last
              />
            </Group>
          </View>
        </Appear>
      </View>
    </CollapsibleScreen>
  );
}

const COVER_HEIGHT = 118;
const AVATAR_SIZE = 92;

/** Một dòng thông tin hồ sơ: nhãn xám nhỏ, giá trị đầy đủ bên dưới. */
function InfoRow({ label, value, last = false }: { label: string; value: string; last?: boolean }) {
  return (
    <>
      <View className="px-4 py-[11px]">
        <Text className="text-[13px] text-ios-secondary">{label}</Text>
        <Text selectable className="mt-[2px] text-[16.5px] text-ios-label">
          {value}
        </Text>
      </View>
      {!last && <Separator />}
    </>
  );
}
