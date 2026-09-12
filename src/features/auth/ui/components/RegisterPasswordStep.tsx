import React, { useState } from 'react';
import { Text, View } from 'react-native';
import { useTranslation } from '../../../../core/config/i18n';
import { IOS_COLORS } from '../../../../core/config/theme';
import { AuthScaffold, Button, LockIcon, TextField } from '../../../../shared/ui';

// ============================================================
// Bước 2b: đặt mật khẩu ngay sau khi OTP hợp lệ.
// ============================================================

export function RegisterPasswordStep({
  password,
  confirmPassword,
  onChange,
  onSubmit,
  onBack,
  error,
  isSubmitting,
  progress,
}: {
  password: string;
  confirmPassword: string;
  onChange: (patch: { password?: string; confirmPassword?: string }) => void;
  onSubmit: () => void;
  onBack: () => void;
  error?: string;
  isSubmitting: boolean;
  progress: { current: number; total: number; label?: string };
}) {
  const { t } = useTranslation();
  const [showPassword, setShowPassword] = useState(false);

  return (
    <AuthScaffold
      onBack={onBack}
      progress={progress}
      heading={t('auth.register.password.heading')}
      subtitle={t('auth.register.password.subtitle')}
    >
      <View className="gap-3">
        <TextField
          label={t('auth.register.password.passwordLabel')}
          leftIcon={<LockIcon size={20} color={IOS_COLORS.secondary} />}
          value={password}
          onChangeText={(value) => onChange({ password: value })}
          placeholder="••••••••"
          secureTextEntry={!showPassword}
          autoCapitalize="none"
          togglePassword
          passwordVisible={showPassword}
          onTogglePassword={() => setShowPassword((value) => !value)}
        />
        <TextField
          label={t('auth.register.password.confirmLabel')}
          leftIcon={<LockIcon size={20} color={IOS_COLORS.secondary} />}
          value={confirmPassword}
          onChangeText={(value) => onChange({ confirmPassword: value })}
          placeholder="••••••••"
          secureTextEntry={!showPassword}
          autoCapitalize="none"
          returnKeyType="go"
          onSubmitEditing={onSubmit}
        />
      </View>

      {!!error && (
        <Text className="ml-1 mt-3 text-[13px] font-medium text-ios-red">{error}</Text>
      )}

      <Button
        title={t('auth.register.password.submit')}
        isLoading={isSubmitting}
        disabled={!password || !confirmPassword}
        onPress={onSubmit}
        className="mt-5"
      />
    </AuthScaffold>
  );
}
