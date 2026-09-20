import React from 'react';
import { Text } from 'react-native';
import { useTranslation } from '../../../../core/config/i18n';
import { useTheme } from '../../../../core/config/theme';
import { formatBirthDateInput, isValidEmail } from '../../../../shared/utils/format.util';
import {
  AuthScaffold,
  Button,
  CalendarIcon,
  FieldGroup,
  MailIcon,
  PressableScale,
  TextField,
  UserIcon,
  useMutedIconColor,
} from '../../../../shared/ui';

// ============================================================
// Bước 1: họ tên, ngày sinh, email.
//
// Giới tính đã bỏ khỏi bước này để rút ngắn form đăng ký; người dùng cập nhật
// sau trong hồ sơ cá nhân nếu cần.
// ============================================================

export interface RegisterInfoValues {
  fullName: string;
  birthDate: string;
  email: string;
}

export function RegisterInfoStep({
  values,
  onChange,
  onSubmit,
  onBack,
  onOpenServerSettings,
  errors,
  isSubmitting,
  progress,
}: {
  values: RegisterInfoValues;
  onChange: (patch: Partial<RegisterInfoValues>) => void;
  onSubmit: () => void;
  onBack: () => void;
  onOpenServerSettings: () => void;
  errors: Partial<Record<keyof RegisterInfoValues, string>> & { form?: string };
  isSubmitting: boolean;
  progress: { current: number; total: number; label?: string };
}) {
  const { t } = useTranslation();
  const { isGlass } = useTheme();
  const iconColor = useMutedIconColor();

  const canSubmit =
    values.fullName.trim().length > 1 &&
    values.birthDate.length === 10 &&
    isValidEmail(values.email);

  return (
    <AuthScaffold
      onBack={onBack}
      progress={progress}
      heading={t('auth.register.info.heading')}
      subtitle={t('auth.register.info.subtitle')}
      footer={
        <PressableScale
          onPress={onOpenServerSettings}
          scaleTo={0.95}
          className="items-center py-1"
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
      }
    >
      <FieldGroup>
        <TextField
          embedded
          label={t('auth.register.info.fullNameLabel')}
          leftIcon={<UserIcon size={20} color={iconColor} />}
          value={values.fullName}
          onChangeText={(fullName) => onChange({ fullName })}
          placeholder={t('auth.register.info.fullNamePlaceholder')}
          autoCapitalize="words"
          error={errors.fullName}
        />
        <TextField
          embedded
          label={t('auth.register.info.birthDateLabel')}
          leftIcon={<CalendarIcon size={20} color={iconColor} />}
          value={values.birthDate}
          onChangeText={(raw) => onChange({ birthDate: formatBirthDateInput(raw) })}
          placeholder="17/05/2004"
          keyboardType="number-pad"
          maxLength={10}
          error={errors.birthDate}
        />
        <TextField
          embedded
          label={t('auth.register.info.emailLabel')}
          leftIcon={<MailIcon size={20} color={iconColor} />}
          value={values.email}
          onChangeText={(email) => onChange({ email })}
          placeholder={t('auth.register.info.emailPlaceholder')}
          autoCapitalize="none"
          autoCorrect={false}
          keyboardType="email-address"
          isValid={isValidEmail(values.email)}
          error={errors.email}
        />
      </FieldGroup>

      {!!errors.form && (
        <Text className="ml-1 mt-4 text-[13px] font-medium text-ios-red">{errors.form}</Text>
      )}

      <Button
        title={t('auth.register.info.submit')}
        isLoading={isSubmitting}
        disabled={!canSubmit}
        onPress={onSubmit}
        className="mt-5"
      />
    </AuthScaffold>
  );
}
