import React, { useEffect, useState } from 'react';
import { View, Text, Alert, FlatList, ActivityIndicator } from 'react-native';
import { useTranslation, formatShortDate, formatTime } from '../../../core/config/i18n';
import type { RootStackScreenProps } from '../../../core/navigation/navigation.types';
import { authService } from '../../../shared/services/auth.service';
import type { TrustedDevice } from '../../../shared/models/user.model';
import { getApiErrorMessage } from '../../../shared/utils/api-error.util';
import { useTheme, IOS_COLORS } from '../../../core/config/theme';
import {
  ScreenContainer,
  NavigationHeader,
  Button,
  ListRow,
  ServerIcon,
  ShieldIcon,
} from '../../../shared/ui';

export function TrustedDevicesScreen({ navigation }: RootStackScreenProps<'TrustedDevices'>) {
  const { t, language } = useTranslation();
  const { isGlass } = useTheme();

  const [devices, setDevices] = useState<TrustedDevice[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [revokingId, setRevokingId] = useState<number | null>(null);

  const fetchDevices = async () => {
    setIsLoading(true);
    try {
      const data = await authService.listTrustedDevices();
      setDevices(data);
    } catch (err) {
      // ignore
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchDevices();
  }, []);

  const handleRevoke = (device: TrustedDevice) => {
    Alert.alert(
      t('settings.account.revokeDeviceTitle', { defaultValue: 'Thu hồi thiết bị?' }),
      t('settings.account.revokeDeviceDesc', { defaultValue: 'Tài khoản sẽ bị đăng xuất khỏi thiết bị này. Bạn sẽ cần nhập OTP khi đăng nhập lại.' }),
      [
        { text: t('common.cancel'), style: 'cancel' },
        {
          text: t('common.confirm', { defaultValue: 'Đồng ý' }),
          style: 'destructive',
          onPress: async () => {
            setRevokingId(device.id);
            try {
              await authService.revokeTrustedDevice(device.id);
              setDevices((prev) => prev.filter((d) => d.id !== device.id));
            } catch (err) {
              Alert.alert(t('common.error'), getApiErrorMessage(err, language));
            } finally {
              setRevokingId(null);
            }
          },
        },
      ]
    );
  };

  return (
    <ScreenContainer>
      <NavigationHeader title={t('settings.account.devices')} onBack={() => navigation.goBack()} />

      {isLoading ? (
        <View className="flex-1 justify-center items-center">
          <ActivityIndicator size="large" color={IOS_COLORS.blue} />
        </View>
      ) : (
        <FlatList
          data={devices}
          keyExtractor={(item) => String(item.id)}
          contentContainerStyle={{ padding: 16, gap: 12 }}
          ListEmptyComponent={
            <View className="items-center justify-center p-8">
              <ShieldIcon size={48} color={isGlass ? 'rgba(255,255,255,0.3)' : IOS_COLORS.secondary} />
              <Text className={['mt-4 text-[15px] text-center', isGlass ? 'text-white' : 'text-ios-label'].join(' ')}>
                Chưa có thiết bị tin cậy nào
              </Text>
            </View>
          }
          renderItem={({ item }) => (
            <View
              className={[
                'rounded-[18px] p-4',
                isGlass ? 'border-[0.5px] border-white/20 bg-white/[0.10]' : 'border border-black/[0.05] bg-ios-card',
              ].join(' ')}
            >
              <View className="flex-row items-center gap-3">
                <View
                  className={[
                    'h-[38px] w-[38px] items-center justify-center rounded-[12px]',
                    isGlass ? 'bg-white/15' : 'bg-primary/10',
                  ].join(' ')}
                >
                  <ServerIcon size={18} color={isGlass ? '#ffffff' : IOS_COLORS.blue} strokeWidth={2.1} />
                </View>
                <View className="flex-1 min-w-0">
                  <Text className={['text-[15px] font-bold', isGlass ? 'text-white' : 'text-ios-label'].join(' ')}>
                    {item.deviceName || 'Thiết bị không xác định'}
                  </Text>
                  <Text className={['mt-1 text-[13px]', isGlass ? 'text-white/60' : 'text-ios-secondary'].join(' ')}>
                    Đăng nhập lần cuối: {formatShortDate(new Date(item.lastUsedAt), language)} {formatTime(new Date(item.lastUsedAt), language)}
                  </Text>
                </View>
              </View>
              <Button
                title="Thu hồi"
                variant="neutral"
                size="sm"
                className="mt-4"
                isLoading={revokingId === item.id}
                disabled={revokingId !== null}
                onPress={() => handleRevoke(item)}
              />
            </View>
          )}
        />
      )}
    </ScreenContainer>
  );
}
