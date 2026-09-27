import React, { useState } from 'react';
import { View, Text, Alert } from 'react-native';
import { useTranslation } from '../../../core/config/i18n';
import type { RootStackScreenProps } from '../../../core/navigation/navigation.types';
import { authService } from '../../../shared/services/auth.service';
import { getApiErrorMessage } from '../../../shared/utils/api-error.util';
import {
  ScreenContainer,
  NavigationHeader,
  TextField,
  Button,
  LockIcon,
  useMutedIconColor,
} from '../../../shared/ui';
import { isValidPassword } from '../../../shared/utils/format.util';

export function ChangePasswordScreen({ navigation }: RootStackScreenProps<'ChangePassword'>) {
  const { t, language } = useTranslation();
  const iconColor = useMutedIconColor();

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [isBusy, setIsBusy] = useState(false);

  const handleSubmit = async () => {
    if (!currentPassword) {
      setError(t('auth.forgot.errors.emptyCurrent', { defaultValue: 'Vui lòng nhập mật khẩu hiện tại.' }));
      return;
    }
    if (!isValidPassword(newPassword)) {
      setError(t('auth.forgot.errors.tooShort'));
      return;
    }
    if (newPassword !== confirmPassword) {
      setError(t('auth.forgot.errors.mismatch'));
      return;
    }

    setIsBusy(true);
    setError('');
    try {
      await authService.changePassword(currentPassword, newPassword);
      Alert.alert(t('common.success'), t('settings.account.changePasswordSuccess', { defaultValue: 'Đổi mật khẩu thành công.' }), [
        { text: 'OK', onPress: () => navigation.goBack() },
      ]);
    } catch (err) {
      setError(getApiErrorMessage(err, language));
    } finally {
      setIsBusy(false);
    }
  };

  return (
    <ScreenContainer>
      <NavigationHeader title={t('settings.account.changePassword')} onBack={() => navigation.goBack()} />

      <View className="p-4 gap-4">
        <TextField
          label={t('auth.forgot.newPassword.passwordLabel', { defaultValue: 'Mật khẩu hiện tại' })}
          leftIcon={<LockIcon size={20} color={iconColor} />}
          value={currentPassword}
          onChangeText={(value) => {
            setCurrentPassword(value);
            setError('');
          }}
          placeholder="••••••••"
          secureTextEntry={!showPassword}
          autoCapitalize="none"
          togglePassword
          passwordVisible={showPassword}
          onTogglePassword={() => setShowPassword((value) => !value)}
        />
        <TextField
          label={t('auth.forgot.newPassword.newLabel', { defaultValue: 'Mật khẩu mới' })}
          leftIcon={<LockIcon size={20} color={iconColor} />}
          value={newPassword}
          onChangeText={(value) => {
            setNewPassword(value);
            setError('');
          }}
          placeholder="••••••••"
          secureTextEntry={!showPassword}
          autoCapitalize="none"
        />
        <TextField
          label={t('auth.forgot.newPassword.confirmLabel', { defaultValue: 'Xác nhận mật khẩu mới' })}
          leftIcon={<LockIcon size={20} color={iconColor} />}
          value={confirmPassword}
          onChangeText={(value) => {
            setConfirmPassword(value);
            setError('');
          }}
          placeholder="••••••••"
          secureTextEntry={!showPassword}
          autoCapitalize="none"
          returnKeyType="go"
          onSubmitEditing={handleSubmit}
        />

        {!!error && (
          <Text className="ml-1 mt-1 text-[13px] font-medium text-ios-red">{error}</Text>
        )}

        <Button
          title={t('common.save', { defaultValue: 'Lưu thay đổi' })}
          isLoading={isBusy}
          disabled={!currentPassword || !newPassword || !confirmPassword}
          onPress={handleSubmit}
          className="mt-4"
        />
      </View>
    </ScreenContainer>
  );
}
