import React, { useState } from 'react';
import { Text, View } from 'react-native';
import { useTranslation } from '../../../core/config/i18n';
import { IOS_COLORS, useTheme } from '../../../core/config/theme';
import type { RootStackScreenProps } from '../../../core/navigation/navigation.types';
import { useAuthStore } from '../../../shared/store/auth.store';
import { useLoadingStore } from '../../../shared/store/loading.store';
import { authService } from '../../../shared/services/auth.service';
import { getApiErrorMessage } from '../../../shared/utils/api-error.util';
import { isValidEmail } from '../../../shared/utils/format.util';
import {
  AuthFooterNote,
  AuthScaffold,
  BoltIcon,
  Button,
  FieldGroup,
  LockIcon,
  LogoWordmark,
  MailIcon,
  NfcIcon,
  OTP_LENGTH,
  PressableScale,
  ShieldIcon,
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

/** Ba lời hứa ngắn của sản phẩm, thay cho danh sách các bước dài dòng cũ. */
const HIGHLIGHTS = [
  { key: 'nfc', Icon: NfcIcon },
  { key: 'auto', Icon: BoltIcon },
  { key: 'trust', Icon: ShieldIcon },
] as const;

export function LoginScreen({ navigation }: RootStackScreenProps<'Login'>) {
  const { t, language } = useTranslation();
  const { palette, isGlass } = useTheme();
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
      const result = await useLoadingStore
        .getState()
        .withLoading(() => login(email, password), t('common.loading'));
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
    if (isVerifying) {
      return;
    }
    if (otp.length !== OTP_LENGTH) {
      setError(t('auth.otp.errors.incomplete', { length: OTP_LENGTH }));
      return;
    }

    setIsVerifying(true);
    setError('');
    try {
      const session = await useLoadingStore
        .getState()
        .withLoading(
          () => authService.verifyDeviceOtp(loginSessionId, otp),
          t('common.loading')
        );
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

  const iconColor = isGlass ? palette.primaryLight : palette.primary;

  return (
    <>
      <AuthScaffold
        showLogo
      heading={t('auth.login.heading')}
      subtitle={t('auth.login.subtitle')}
      hero={
        <View className="mt-6 flex-row gap-2">
          {HIGHLIGHTS.map(({ key, Icon }) => (
            <View
              key={key}
              className={[
                'min-h-[74px] flex-1 justify-between rounded-[16px] p-[11px]',
                isGlass
                  ? 'border-[0.5px] border-white/20 bg-white/[0.10]'
                  : 'border border-black/[0.05] bg-ios-card',
              ].join(' ')}
            >
              <Icon size={19} color={iconColor} strokeWidth={2} />
              <Text
                numberOfLines={2}
                className={[
                  'text-[11.5px] font-semibold leading-[14px]',
                  isGlass ? 'text-white/75' : 'text-ios-label',
                ].join(' ')}
              >
                {t(`auth.login.highlights.${key}`)}
              </Text>
            </View>
          ))}
        </View>
      }
      footer={
        <>
          <AuthFooterNote>{t('auth.login.terms')}</AuthFooterNote>
          <PressableScale
            onPress={() => setServerSheetOpen(true)}
            scaleTo={0.95}
            className="mt-3 items-center py-1"
          >
            <Text
              className={[
                'text-[11px] font-medium',
                isGlass ? 'text-white/40' : 'text-ios-tertiary',
              ].join(' ')}
            >
              {t('settings.system.serverUrl')}
            </Text>
          </PressableScale>
        </>
      }
    >
      <FieldGroup>
        <TextField
          embedded
          label={t('auth.login.emailLabel')}
          leftIcon={
            <MailIcon
              size={20}
              color={isGlass ? 'rgba(255,255,255,0.6)' : IOS_COLORS.secondary}
            />
          }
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
          leftIcon={
            <LockIcon
              size={20}
              color={isGlass ? 'rgba(255,255,255,0.6)' : IOS_COLORS.secondary}
            />
          }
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

      <View className="mt-2 flex-row justify-end">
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
        className="mt-2"
      />

      <View className="mt-6 flex-row items-center gap-3">
        <View className={['h-[0.5px] flex-1', isGlass ? 'bg-white/20' : 'bg-black/15'].join(' ')} />
        <Text
          className={['text-[12.5px]', isGlass ? 'text-white/50' : 'text-ios-secondary'].join(' ')}
        >
          {t('common.or')}
        </Text>
        <View className={['h-[0.5px] flex-1', isGlass ? 'bg-white/20' : 'bg-black/15'].join(' ')} />
      </View>

      <View className="mt-5 items-center">
        <Text
          className={[
            'mb-[10px] text-[13px]',
            isGlass ? 'text-white/60' : 'text-ios-secondary',
          ].join(' ')}
        >
          {t('auth.login.noAccount')}
        </Text>
        <Button
          title={t('auth.login.registerNow')}
          variant={isGlass ? 'secondary' : 'neutral'}
          onPress={() => navigation.navigate('Register')}
        />
      </View>

      <View className="mt-8 items-center opacity-70">
        <LogoWordmark size={26} tagline={t('common.tagline')} />
      </View>
    </AuthScaffold>

    <ServerSettingsSheet
      visible={serverSheetOpen}
      onClose={() => setServerSheetOpen(false)}
    />
    </>
  );
}
