import React from 'react';
import { Text, View } from 'react-native';
import QRCode from 'react-native-qrcode-svg';
import { useTranslation } from '../../../core/config/i18n';
import { IOS_COLORS, useTheme } from '../../../core/config/theme';
import type { RootStackScreenProps } from '../../../core/navigation/navigation.types';
import { useAuthStore } from '../../../shared/store/auth.store';
import {
  Group,
  ListRow,
  NavigationHeader,
  ScreenContainer,
} from '../../../shared/ui';

// ============================================================
// Mã QR định danh để quét ở trụ cổng thay cho thẻ RFID.
// Nội dung mã là chuỗi UNIPARK:<userId> - trụ cổng đọc userId rồi đối chiếu
// với phiên đỗ, không nhúng token hay thông tin cá nhân vào mã.
// ============================================================

export function QrCodeScreen({ navigation }: RootStackScreenProps<'QrCode'>) {
  const { t } = useTranslation();
  const { palette } = useTheme();
  const user = useAuthStore((s) => s.user);

  const identifier = String(user?.id ?? 'guest');
  const qrValue = `UNIPARK:${identifier}`;

  return (
    <ScreenContainer>
      <NavigationHeader
        title={t('home.qrModal.title')}
        onBack={() => navigation.goBack()}
      />

      <View className="flex-1 px-4 pt-6">
        <Text className="px-1 text-[15px] leading-[21px] text-ios-secondary">
          {t('home.qrModal.desc')}
        </Text>

        <View className="mt-6 items-center rounded-[20px] bg-ios-card p-6">
          <QRCode
            value={qrValue}
            size={228}
            color={IOS_COLORS.label}
            backgroundColor="#ffffff"
          />
          <Text className="mt-5 text-[13px] font-semibold tracking-tight text-primary">
            {t('home.qrModal.uid', { uid: identifier.slice(0, 12).toUpperCase() })}
          </Text>
        </View>

        <View className="mt-6">
          <Group>
            <ListRow
              title={t('settings.account.profile')}
              value={user?.fullName ?? user?.email ?? ''}
              showChevron={false}
            />
            <ListRow
              title={t('gender.label')}
              value={user?.gender ? t(`gender.${user.gender}`) : '—'}
              showChevron={false}
            />
            <ListRow
              title={t('home.metrics.reputation')}
              value={String(user?.reputationPoint ?? 0)}
              showChevron={false}
              last
            />
          </Group>
        </View>

        <Text
          style={{ color: palette.primary }}
          className="mt-6 text-center text-[12.5px] font-medium"
        >
          {t('common.appName')}
        </Text>
      </View>
    </ScreenContainer>
  );
}
