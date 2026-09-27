import React, { useState } from 'react';
import { Text, View } from 'react-native';
import { useTranslation } from '../../../core/config/i18n';
import type { RootStackScreenProps } from '../../../core/navigation/navigation.types';
import { authService } from '../../../shared/services/auth.service';
import { useAuthStore } from '../../../shared/store/auth.store';
import { useLoadingStore } from '../../../shared/store/loading.store';
import { getApiErrorMessage } from '../../../shared/utils/api-error.util';
import { isValidEmail, isValidPassword } from '../../../shared/utils/format.util';
import type { AccountSummary } from '../../../shared/models/user.model';
import {
  AuthScaffold,
  Avatar,
  Button,
  EmptyState,
  LockIcon,
  MailIcon,
  OTP_LENGTH,
  OptionCard,
  SearchIcon,
  TextButton,
  TextField,
  useMutedIconColor,
} from '../../../shared/ui';
import { OtpStep } from './components/OtpStep';

// ============================================================
// Quên mật khẩu, 4 bước:
// nhập email -> chọn tài khoản -> nhập OTP -> đặt mật khẩu mới (đăng nhập luôn)
//
// OTP được Backend đối chiếu ở đúng lần gọi cuối (password-reset/complete) vì
// mã chỉ dùng được một lần - nên nếu mã sai, màn đặt mật khẩu sẽ báo lỗi và
// cho quay lại bước nhập mã.
// ============================================================

type Step = 'email' | 'accounts' | 'otp' | 'password';

const TOTAL_STEPS = 4;
const STEP_INDEX: Record<Step, number> = {
  email: 1,
  accounts: 2,
  otp: 3,
  password: 4,
};

export function ForgotPasswordScreen({
  navigation,
}: RootStackScreenProps<'ForgotPassword'>) {
  const { t, language } = useTranslation();
  const iconColor = useMutedIconColor();
  const applySession = useAuthStore((s) => s.applySession);

  const [step, setStep] = useState<Step>('email');
  const [email, setEmail] = useState('');
  const [accounts, setAccounts] = useState<AccountSummary[]>([]);
  const [selectedRef, setSelectedRef] = useState<string | null>(null);
  const [maskedEmail, setMaskedEmail] = useState('');
  const [otp, setOtp] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [isBusy, setIsBusy] = useState(false);

  const progress = { current: STEP_INDEX[step], total: TOTAL_STEPS };

  const handleLookup = async () => {
    if (!isValidEmail(email)) {
      setError(t('auth.login.errors.invalidEmail'));
      return;
    }

    setIsBusy(true);
    setError('');
    try {
      const found = await useLoadingStore
        .getState()
        .withLoading(() => authService.lookupAccounts(email), t('common.loading'));
      const foundAccounts = Array.isArray(found) ? found : [];
      setAccounts(foundAccounts);
      setSelectedRef(
        foundAccounts.length === 1 ? foundAccounts[0].accountRef : null
      );
      setStep('accounts');
    } catch (err) {
      setError(getApiErrorMessage(err, language));
    } finally {
      setIsBusy(false);
    }
  };

  const handleSendOtp = async () => {
    if (!selectedRef) {
      return;
    }

    setIsBusy(true);
    setError('');
    try {
      const result = await useLoadingStore
        .getState()
        .withLoading(
          () => authService.sendPasswordResetOtp(selectedRef),
          t('common.loading')
        );
      setMaskedEmail(result.maskedEmail);
      setOtp('');
      setStep('otp');
    } catch (err) {
      setError(getApiErrorMessage(err, language));
    } finally {
      setIsBusy(false);
    }
  };

  const handleResendOtp = async () => {
    if (!selectedRef) {
      return;
    }
    await useLoadingStore
      .getState()
      .withLoading(
        () => authService.sendPasswordResetOtp(selectedRef),
        t('common.loading')
      )
      .catch(() => undefined);
  };

  const handleCompleteReset = async () => {
    if (!isValidPassword(password)) {
      setError(t('auth.forgot.errors.tooShort'));
      return;
    }
    if (password !== confirmPassword) {
      setError(t('auth.forgot.errors.mismatch'));
      return;
    }
    if (!selectedRef) {
      return;
    }

    setIsBusy(true);
    setError('');
    try {
      const session = await useLoadingStore
        .getState()
        .withLoading(
          () =>
            authService.completePasswordReset({
              accountRef: selectedRef,
              otp,
              newPassword: password,
            }),
          t('common.loading')
        );
      await applySession(session);
    } catch (err) {
      setError(getApiErrorMessage(err, language));
    } finally {
      setIsBusy(false);
    }
  };

  // --- Bước 1: nhập email ---
  if (step === 'email') {
    return (
      <AuthScaffold
        onBack={() => navigation.goBack()}
        progress={progress}
        heading={t('auth.forgot.findAccount.heading')}
        subtitle={t('auth.forgot.findAccount.subtitle')}
      >
        <TextField
          label={t('auth.login.emailLabel')}
          leftIcon={<MailIcon size={20} color={iconColor} />}
          value={email}
          onChangeText={(value) => {
            setEmail(value);
            setError('');
          }}
          placeholder={t('auth.login.emailPlaceholder')}
          autoCapitalize="none"
          autoCorrect={false}
          keyboardType="email-address"
          returnKeyType="go"
          onSubmitEditing={handleLookup}
          isValid={isValidEmail(email)}
          error={error}
        />

        <Button
          title={t('auth.forgot.findAccount.submit')}
          isLoading={isBusy}
          disabled={!isValidEmail(email)}
          onPress={handleLookup}
          className="mt-5"
        />
      </AuthScaffold>
    );
  }

  // --- Bước 2: chọn tài khoản ---
  if (step === 'accounts') {
    const isEmpty = accounts.length === 0;

    return (
      <AuthScaffold
        onBack={() => setStep('email')}
        progress={progress}
        heading={t('auth.forgot.chooseAccount.heading')}
        subtitle={
          isEmpty ? undefined : t('auth.forgot.chooseAccount.subtitle')
        }
      >
        {isEmpty ? (
          <EmptyState
            icon={<SearchIcon size={24} color={iconColor} />}
            title={t('auth.forgot.chooseAccount.empty')}
            description={email.trim()}
            action={
              <Button
                title={t('auth.forgot.chooseAccount.tryAnother')}
                variant="neutral"
                onPress={() => setStep('email')}
              />
            }
          />
        ) : (
          <>
            <View className="gap-3">
              {accounts.map((account) => (
                <OptionCard
                  key={account.accountRef}
                  title={account.fullName ?? account.maskedEmail}
                  subtitle={account.maskedEmail}
                  caption={t(`roles.${account.role}`)}
                  leading={<Avatar name={account.fullName ?? account.maskedEmail} size={42} />}
                  selected={selectedRef === account.accountRef}
                  onPress={() => setSelectedRef(account.accountRef)}
                />
              ))}
            </View>

            {!!error && (
              <Text className="ml-1 mt-3 text-[13px] font-medium text-ios-red">
                {error}
              </Text>
            )}

            <Button
              title={t('auth.forgot.chooseAccount.submit')}
              isLoading={isBusy}
              disabled={!selectedRef}
              onPress={handleSendOtp}
              className="mt-5"
            />
          </>
        )}
      </AuthScaffold>
    );
  }

  // --- Bước 3: nhập OTP ---
  if (step === 'otp') {
    return (
      <OtpStep
        email={maskedEmail}
        otp={otp}
        onChangeOtp={(value) => {
          setOtp(value);
          setError('');
        }}
        error={error}
        progress={progress}
        onBack={() => setStep('accounts')}
        onResend={handleResendOtp}
        submitLabel={t('common.continue')}
        onSubmit={() => {
          if (otp.length !== OTP_LENGTH) {
            setError(t('auth.otp.errors.incomplete', { length: OTP_LENGTH }));
            return;
          }
          setError('');
          setStep('password');
        }}
      />
    );
  }

  // --- Bước 4: đặt mật khẩu mới rồi đăng nhập luôn ---
  return (
    <AuthScaffold
      onBack={() => setStep('otp')}
      progress={progress}
      heading={t('auth.forgot.newPassword.heading')}
      subtitle={t('auth.forgot.newPassword.subtitle')}
    >
      <View className="gap-3">
        <TextField
          label={t('auth.forgot.newPassword.passwordLabel')}
          leftIcon={<LockIcon size={20} color={iconColor} />}
          value={password}
          onChangeText={(value) => {
            setPassword(value);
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
          label={t('auth.forgot.newPassword.confirmLabel')}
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
          onSubmitEditing={handleCompleteReset}
        />
      </View>

      {!!error && (
        <View className="mt-3">
          <Text className="ml-1 text-[13px] font-medium text-ios-red">{error}</Text>
          <TextButton
            title={t('auth.otp.heading')}
            tone="muted"
            onPress={() => setStep('otp')}
          />
        </View>
      )}

      <Button
        title={t('auth.forgot.newPassword.submit')}
        isLoading={isBusy}
        disabled={!password || !confirmPassword}
        onPress={handleCompleteReset}
        className="mt-5"
      />
    </AuthScaffold>
  );
}
