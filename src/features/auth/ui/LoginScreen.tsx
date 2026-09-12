import React, { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { useTranslation } from '../../../core/config/i18n';
import { IOS_COLORS } from '../../../core/config/theme';
import type { RootStackScreenProps } from '../../../core/navigation/navigation.types';
import { useAuthStore } from '../../../shared/store/auth.store';
import { authService } from '../../../shared/services/auth.service';
import { getApiErrorMessage } from '../../../shared/utils/api-error.util';
import { isValidEmail } from '../../../shared/utils/format.util';
import {
  AuthFooterNote,
  AuthScaffold,
  Button,
  FieldGroup,
  LockIcon,
  MailIcon,
  OTP_LENGTH,
  TextButton,
  TextField,
} from '../../../shared/ui';
import { OtpStep } from './components/OtpStep';
import { ServerSettingsSheet } from './components/ServerSettingsSheet';

// ============================================================
// Đăng nhập bằng email trường + mật khẩu.
// Nếu Backend báo đây là thiết bị mới thì màn chuyển sang bước nhập OTP
// ngay tại chỗ, không đẩy sang màn khác - người dùng không mất ngữ cảnh.
// ============================================================

type Step = 'credentials' | 'device-otp';

export function LoginScreen({ navigation }: RootStackScreenProps<'Login'>) {
  const { t, language } = useTranslation();
  const { login, applySession, isSubmitting } = useAuthStore();

  const [step, setStep] = useState<Step>('credentials');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [loginSessionId, setLoginSessionId] = useState('');
  const [otp, setOtp] = useState('');
  const [isVerifying, setIsVerifying] = useState(false);
  const [serverSheetOpen, setServerSheetOpen] = useState(false);

  const canSubmit = email.trim().length > 0 && password.length > 0;

  const handleLogin = async () => {
    setError('');

    if (!canSubmit) {
      setError(t('auth.login.errors.emptyFields'));
      return;
    }
    if (!isValidEmail(email)) {
      setError(t('auth.login.errors.invalidEmail'));
      return;
    }

    try {
      const result = await login(email, password);
      if (result.status === 'NEW_DEVICE_OTP_REQUIRED') {
        setLoginSessionId(result.loginSessionId);
        setOtp('');
        setStep('device-otp');
      }
      // status SUCCESS: store đã bật isAuthenticated, RootNavigator tự đổi màn.
    } catch (err) {
      setError(getApiErrorMessage(err, language));
    }
  };

  const handleVerifyOtp = async () => {
    if (otp.length !== OTP_LENGTH) {
      setError(t('auth.otp.errors.incomplete', { length: OTP_LENGTH }));
      return;
    }

    setIsVerifying(true);
    setError('');
    try {
      const session = await authService.verifyDeviceOtp(loginSessionId, otp);
      await applySession(session);
    } catch (err) {
      setError(getApiErrorMessage(err, language));
    } finally {
      setIsVerifying(false);
    }
  };

  if (step === 'device-otp') {
    return (
      <OtpStep
        email={email}
        otp={otp}
        onChangeOtp={(value) => {
          setOtp(value);
          setError('');
        }}
        error={error}
        isSubmitting={isVerifying}
        onSubmit={handleVerifyOtp}
        onBack={() => {
          setStep('credentials');
          setError('');
        }}
        onResend={handleLogin}
        submitLabel={t('auth.login.submit')}
      />
    );
  }

  return (
    <AuthScaffold
      showLogo
      heading={t('auth.login.heading')}
      subtitle={t('auth.login.subtitle')}
      footer={
        <>
          <AuthFooterNote>{t('auth.login.terms')}</AuthFooterNote>
          <Pressable
            onPress={() => setServerSheetOpen(true)}
            hitSlop={8}
            className="mt-3 items-center active:opacity-60"
          >
            <Text className="text-[11px] font-medium text-ios-tertiary">
              {t('settings.system.serverUrl')}
            </Text>
          </Pressable>
        </>
      }
    >
      <FieldGroup>
        <TextField
          embedded
          label={t('auth.login.emailLabel')}
          leftIcon={<MailIcon size={20} color={IOS_COLORS.secondary} />}
          value={email}
          onChangeText={(value) => {
            setEmail(value);
            setError('');
          }}
          placeholder={t('auth.login.emailPlaceholder')}
          autoCapitalize="none"
          autoCorrect={false}
          keyboardType="email-address"
          textContentType="emailAddress"
          isValid={isValidEmail(email)}
        />
        <TextField
          embedded
          label={t('auth.login.passwordLabel')}
          leftIcon={<LockIcon size={20} color={IOS_COLORS.secondary} />}
          value={password}
          onChangeText={(value) => {
            setPassword(value);
            setError('');
          }}
          placeholder={t('auth.login.passwordPlaceholder')}
          secureTextEntry={!showPassword}
          autoCapitalize="none"
          textContentType="password"
          returnKeyType="go"
          onSubmitEditing={handleLogin}
          togglePassword
          passwordVisible={showPassword}
          onTogglePassword={() => setShowPassword((value) => !value)}
        />
      </FieldGroup>

      {!!error && (
        <Text className="ml-1 mt-3 text-[13px] font-medium text-ios-red">{error}</Text>
      )}

      <View className="mt-3 flex-row justify-end">
        <TextButton
          title={t('auth.login.forgotPassword')}
          onPress={() => navigation.navigate('ForgotPassword')}
        />
      </View>

      <Button
        title={t('auth.login.submit')}
        isLoading={isSubmitting}
        disabled={!canSubmit}
        onPress={handleLogin}
        className="mt-3"
      />

      <View className="mt-6 flex-row items-center gap-3">
        <View className="h-[0.5px] flex-1 bg-black/15" />
        <Text className="text-[12.5px] text-ios-secondary">{t('common.or')}</Text>
        <View className="h-[0.5px] flex-1 bg-black/15" />
      </View>

      <Button
        title={t('auth.login.registerNow')}
        variant="neutral"
        onPress={() => navigation.navigate('Register')}
        className="mt-5"
      />

      <View className="mt-8 gap-[14px]">
        {(['one', 'two', 'three'] as const).map((key, index) => (
          <View key={key} className="flex-row items-center gap-3">
            <View className="h-[26px] w-[26px] items-center justify-center rounded-full bg-primary/12">
              <Text className="text-[12px] font-bold text-primary">{index + 1}</Text>
            </View>
            <Text className="flex-1 text-[14px] font-medium text-ios-label/80">
              {t(`auth.login.steps.${key}`)}
            </Text>
          </View>
        ))}
      </View>

      <ServerSettingsSheet
        visible={serverSheetOpen}
        onClose={() => setServerSheetOpen(false)}
      />
    </AuthScaffold>
  );
}
