import React, { useState } from 'react';
import { View } from 'react-native';
import { greetingKey, LANGUAGE_OPTIONS, useTranslation } from '../../../core/config/i18n';
import { useDisplaySizes, useTheme } from '../../../core/config/theme';
import type { RootStackScreenProps } from '../../../core/navigation/navigation.types';
import { useAuthStore } from '../../../shared/store/auth.store';
import { useLoadingStore } from '../../../shared/store/loading.store';
import { authService } from '../../../shared/services/auth.service';
import { getApiErrorMessage } from '../../../shared/utils/api-error.util';
import { isValidEmail } from '../../../shared/utils/format.util';
import {
  AuthFooterNote,
  AuthScaffold,
  Button,
  FieldGroup,
  GlassSurface,
  GlobeIcon,
  Group,
  GroupTitle,
  ListRow,
  LockIcon,
  MailIcon,
  OTP_LENGTH,
  PressableScale,
  Text,
  TextButton,
  TextField,
  WarnIcon,
} from '../../../shared/ui';
import { OtpStep } from './components/OtpStep';
import { ServerSettingsSheet } from './components/ServerSettingsSheet';

// ============================================================
// Đăng nhập bằng email trường + mật khẩu.
// Nếu Backend báo đây là thiết bị mới thì màn chuyển sang bước nhập OTP
// ngay tại chỗ, không đẩy sang màn khác - người dùng không mất ngữ cảnh.
//
// Bố cục theo trang chủ (ảnh phong cảnh + nút kính) và Cài đặt (thẻ nhóm): ô nhập liệu và nút
// Đăng nhập là phần chính; đăng ký và máy chủ là các dòng nhóm bên dưới như trong Cài đặt.
// ============================================================

type Step = 'credentials' | 'device-otp';

export function LoginScreen({ navigation }: RootStackScreenProps<'Login'>) {
  const { t, language } = useTranslation();
  const { login, applySession, isSubmitting, serverUrl } = useAuthStore();
  const { ios } = useTheme();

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

  return (
    <>
      <AuthScaffold
        showLogo
        eyebrow={t(greetingKey())}
        heading={t('auth.login.heading')}
        subtitle={t('auth.login.subtitle')}
        headerRight={<LanguageSwitch />}
        footer={<AuthFooterNote>{t('auth.login.terms')}</AuthFooterNote>}
      >
        <FieldGroup>
          <TextField
            embedded
            label={t('auth.login.emailLabel')}
            leftIcon={<MailIcon size={20} color={ios.secondary} />}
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
            leftIcon={<LockIcon size={20} color={ios.secondary} />}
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
          <View
            accessibilityLiveRegion="polite"
            className="mx-4 mt-3 flex-row items-start gap-2"
          >
            <View className="mt-[1px]">
              <WarnIcon size={16} color={ios.red} strokeWidth={2.2} />
            </View>
            <Text className="min-w-0 flex-1 text-[13.5px] leading-[19px] text-ios-red">
              {error}
            </Text>
          </View>
        )}

        <View className="mt-1 flex-row justify-end px-1">
          <TextButton
            title={t('auth.login.forgotPassword')}
            onPress={() => navigation.navigate('ForgotPassword')}
          />
        </View>

        {/* Không làm mờ nút khi còn trống ô: bấm vào sẽ báo đúng ô cần nhập */}
        <Button
          title={t('auth.login.submit')}
          isLoading={isSubmitting}
          onPress={handleLogin}
          className="mt-1"
        />

        <GroupTitle>{t('auth.login.noAccount')}</GroupTitle>
        <Group>
          <ListRow
            title={t('auth.login.createAccount')}
            onPress={() => navigation.navigate('Register')}
            last
          />
        </Group>

        <GroupTitle>{t('settings.sections.system')}</GroupTitle>
        <Group>
          {/* Tên máy chủ dài - để ở dòng phụ cho hiện đủ thay vì bị cắt ở cột giá trị */}
          <ListRow
            title={t('settings.system.serverUrl')}
            subtitle={serverHost(serverUrl)}
            onPress={() => setServerSheetOpen(true)}
            last
          />
        </Group>
      </AuthScaffold>

      <ServerSettingsSheet
        visible={serverSheetOpen}
        onClose={() => setServerSheetOpen(false)}
      />
    </>
  );
}

/** Nút kính đổi ngôn ngữ ngay trên ảnh - chọn được trước khi đăng nhập. */
function LanguageSwitch() {
  const { t, language, setLanguage } = useTranslation();
  const { ios } = useTheme();
  const { component } = useDisplaySizes();
  const height = Math.round(40 * component);
  const next = LANGUAGE_OPTIONS.find((option) => option.id !== language) ?? LANGUAGE_OPTIONS[0];

  return (
    <PressableScale
      onPress={() => setLanguage(next.id)}
      scaleTo={0.94}
      accessibilityRole="button"
      accessibilityLabel={t(next.labelKey)}
      hitSlop={6}
    >
      <GlassSurface
        radius={height / 2}
        style={{ height }}
        contentClassName="flex-row items-center gap-[6px] px-[14px]"
      >
        <GlobeIcon size={17} color={ios.label} strokeWidth={1.9} />
        <Text className="text-[14px] font-semibold tracking-tight text-ios-label">
          {language.toUpperCase()}
        </Text>
      </GlassSurface>
    </PressableScale>
  );
}

/** Chỉ hiện tên máy, bỏ http:// và dấu / cuối cho vừa một dòng. */
function serverHost(url: string): string {
  return url.replace(/^https?:\/\//i, '').replace(/\/+$/, '');
}
