import React, { useEffect, useState } from 'react';
import { ActivityIndicator, ScrollView, View } from 'react-native';
import { useTranslation, formatShortDate, formatTime } from '../../../core/config/i18n';
import type { RootStackScreenProps } from '../../../core/navigation/navigation.types';
import { authService } from '../../../shared/services/auth.service';
import type { TrustedDevice } from '../../../shared/models/user.model';
import { getApiErrorMessage } from '../../../shared/utils/api-error.util';
import { useTheme } from '../../../core/config/theme';
import { useAuthStore } from '../../../shared/store/auth.store';
import {
  EmptyState,
  Group,
  NavigationHeader,
  ScreenContainer,
  Separator,
  showAlert,
  SkeletonRow,
  Text,
  TextButton,
} from '../../../shared/ui';

// ============================================================
// Thiết bị tin cậy: các máy đã đăng nhập không cần OTP. Thu hồi một máy là đăng xuất máy đó,
// lần sau phải nhập OTP lại.
// ============================================================

export function TrustedDevicesScreen({ navigation }: RootStackScreenProps<'TrustedDevices'>) {
  const { t, language } = useTranslation();
  const { ios } = useTheme();
  const isBypassMode = useAuthStore((s) => s.isBypassMode);

  const [devices, setDevices] = useState<TrustedDevice[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [revokingId, setRevokingId] = useState<number | null>(null);

  useEffect(() => {
    // Chế độ bỏ qua đăng nhập không có Backend để hỏi.
    if (isBypassMode) {
      setIsLoading(false);
      return;
    }
    void authService
      .listTrustedDevices()
      .then(setDevices)
      // Danh sách rỗng vẫn là trạng thái dùng được khi mất mạng.
      .catch(() => undefined)
      .finally(() => setIsLoading(false));
  }, [isBypassMode]);

  const handleRevoke = (device: TrustedDevice) => {
    showAlert(t('settings.devices.revokeTitle'), t('settings.devices.revokeDesc'), [
      { text: t('common.cancel'), style: 'cancel' },
      {
        text: t('settings.devices.revoke'),
        style: 'destructive',
        onPress: async () => {
          setRevokingId(device.id);
          try {
            await authService.revokeTrustedDevice(device.id);
            setDevices((prev) => prev.filter((item) => item.id !== device.id));
          } catch (err) {
            showAlert(t('common.error'), getApiErrorMessage(err, language), undefined, { tone: 'danger' });
          } finally {
            setRevokingId(null);
          }
        },
      },
    ]);
  };

  return (
    <ScreenContainer>
      <NavigationHeader title={t('settings.account.devices')} onBack={() => navigation.goBack()} />

      <ScrollView
        contentContainerStyle={{ padding: 16, paddingBottom: 48 }}
        showsVerticalScrollIndicator={false}
      >
        {/* Lần tải đầu giữ chỗ vài dòng cùng khung dòng thiết bị, không xoay cả màn */}
        {isLoading ? (
          <Group>
            <SkeletonRow titleWidth="50%" subtitleWidth="62%" value />
            <SkeletonRow titleWidth="42%" subtitleWidth="56%" value />
            <SkeletonRow titleWidth="56%" subtitleWidth="64%" value last />
          </Group>
        ) : devices.length === 0 ? (
          <Group>
            <EmptyState
              title={t('settings.devices.empty')}
              description={t('settings.devices.emptyDesc')}
            />
          </Group>
        ) : (
          <>
            <Group>
              {devices.map((device, index) => {
                const lastUsed = new Date(device.lastUsedAt);
                return (
                  <React.Fragment key={device.id}>
                    <View className="flex-row items-center gap-3 px-4 py-[12px]">
                      <View className="min-w-0 flex-1">
                        <Text
                          numberOfLines={1}
                          className="text-[16.5px] tracking-tight text-ios-label"
                        >
                          {device.deviceName || t('settings.devices.unknown')}
                        </Text>
                        <Text className="mt-[2px] text-[13px] text-ios-secondary">
                          {t('settings.devices.lastUsed', {
                            date: formatShortDate(lastUsed, language),
                            time: formatTime(lastUsed, language),
                          })}
                        </Text>
                      </View>
                      {revokingId === device.id ? (
                        <ActivityIndicator size="small" color={ios.secondary} />
                      ) : (
                        <TextButton
                          title={t('settings.devices.revoke')}
                          tone="danger"
                          disabled={revokingId !== null}
                          onPress={() => handleRevoke(device)}
                        />
                      )}
                    </View>
                    {index < devices.length - 1 && <Separator />}
                  </React.Fragment>
                );
              })}
            </Group>
            <Text className="mx-4 mt-2 text-[13px] leading-[18px] text-ios-secondary">
              {t('settings.devices.hint')}
            </Text>
          </>
        )}
      </ScrollView>
    </ScreenContainer>
  );
}
