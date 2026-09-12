import React from 'react';
import { Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTranslation } from '../../../../core/config/i18n';
import { useTheme } from '../../../../core/config/theme';
import {
  Button,
  CheckIcon,
  LogoMark,
  ScreenContainer,
} from '../../../../shared/ui';

// ============================================================
// Màn chào mừng sau khi hoàn tất đăng ký: nhắc lại tên người dùng và
// tóm tắt những gì họ vừa thiết lập xong trước khi vào trang chủ.
// ============================================================

export function WelcomeIntro({
  name,
  completedSteps,
  onStart,
}: {
  name: string;
  completedSteps: string[];
  onStart: () => void;
}) {
  const { t } = useTranslation();
  const { palette } = useTheme();
  const insets = useSafeAreaInsets();

  return (
    <ScreenContainer>
      <View
        style={{ paddingTop: insets.top + 40, paddingBottom: insets.bottom + 24 }}
        className="flex-1 px-6"
      >
        <LogoMark size={84} />

        <Text className="mt-7 text-[34px] font-bold leading-[38px] tracking-tighter text-ios-label">
          {t('auth.register.welcome.heading', { name })}
        </Text>
        <Text className="mt-[10px] text-[15px] leading-[22px] text-ios-secondary">
          {t('auth.register.welcome.subtitle')}
        </Text>

        <View className="mt-8 gap-[14px]">
          {completedSteps.map((step) => (
            <View key={step} className="flex-row items-center gap-3">
              <View className="h-[26px] w-[26px] items-center justify-center rounded-full bg-primary">
                <CheckIcon size={14} color={palette.onPrimary} strokeWidth={3} />
              </View>
              <Text className="flex-1 text-[14px] font-medium text-ios-label/80">{step}</Text>
            </View>
          ))}
        </View>

        <View className="flex-1" />

        <Button title={t('auth.register.welcome.cta')} onPress={onStart} />
      </View>
    </ScreenContainer>
  );
}
