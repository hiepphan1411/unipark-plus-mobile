import React, { useState } from 'react';

import { useTranslation } from '../../../core/config/i18n';
import type { RootStackScreenProps } from '../../../core/navigation/navigation.types';
import { authService } from '../../../shared/services/auth.service';
import { getApiErrorMessage } from '../../../shared/utils/api-error.util';
import {
  Button,
  FieldGroup,
  KeyboardAwareScrollView,
  LockIcon,
  NavigationHeader,
  ScreenContainer,
  showAlert,
  Text,
  TextField,
  useMutedIconColor,
} from '../../../shared/ui';
import { isValidPassword } from '../../../shared/utils/format.util';

// ============================================================
// Đổi mật khẩu khi đã đăng nhập: mật khẩu hiện tại + mật khẩu mới nhập hai lần.
// ============================================================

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
      setError(t('settings.changePassword.errors.emptyCurrent'));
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
      showAlert(t('common.success'), t('settings.changePassword.success'), [
        { text: t('common.done'), onPress: () => navigation.goBack() },
      ], { tone: 'success' });
    } catch (err) {
      setError(getApiErrorMessage(err, language));
    } finally {
      setIsBusy(false);
    }
  };

  const clearError = () => setError('');

  return (
    <ScreenContainer>
      <NavigationHeader title={t('settings.account.changePassword')} onBack={() => navigation.goBack()} />

      <KeyboardAwareScrollView contentContainerStyle={{ padding: 16, paddingBottom: 48 }}>
        <FieldGroup>
          <TextField
            embedded
            label={t('settings.changePassword.current')}
            leftIcon={<LockIcon size={20} color={iconColor} />}
            value={currentPassword}
            onChangeText={(value) => {
              setCurrentPassword(value);
              clearError();
            }}
            placeholder="••••••••"
            secureTextEntry={!showPassword}
            autoCapitalize="none"
            togglePassword
            passwordVisible={showPassword}
            onTogglePassword={() => setShowPassword((value) => !value)}
          />
        </FieldGroup>

        <FieldGroup className="mt-5">
          <TextField
            embedded
            label={t('auth.forgot.newPassword.passwordLabel')}
            leftIcon={<LockIcon size={20} color={iconColor} />}
            value={newPassword}
            onChangeText={(value) => {
              setNewPassword(value);
              clearError();
            }}
            placeholder="••••••••"
            secureTextEntry={!showPassword}
            autoCapitalize="none"
          />
          <TextField
            embedded
            label={t('auth.forgot.newPassword.confirmLabel')}
            leftIcon={<LockIcon size={20} color={iconColor} />}
            value={confirmPassword}
            onChangeText={(value) => {
              setConfirmPassword(value);
              clearError();
            }}
            placeholder="••••••••"
            secureTextEntry={!showPassword}
            autoCapitalize="none"
            returnKeyType="go"
            onSubmitEditing={handleSubmit}
          />
        </FieldGroup>

        <Text className="mx-4 mt-2 text-[13px] leading-[18px] text-ios-secondary">
          {t('settings.changePassword.hint')}
        </Text>

        {!!error && <Text className="mx-4 mt-3 text-[13px] text-ios-red">{error}</Text>}

        <Button
          title={t('common.save')}
          isLoading={isBusy}
          disabled={!currentPassword || !newPassword || !confirmPassword}
          onPress={handleSubmit}
          className="mt-6"
        />
      </KeyboardAwareScrollView>
    </ScreenContainer>
  );
}
