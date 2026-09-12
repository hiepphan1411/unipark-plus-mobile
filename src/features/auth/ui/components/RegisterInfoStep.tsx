import React from 'react';
import { Text, View } from 'react-native';
import { useTranslation } from '../../../../core/config/i18n';
import { IOS_COLORS } from '../../../../core/config/theme';
import type { Gender } from '../../../../shared/models/user.model';
import { formatBirthDateInput, isValidEmail } from '../../../../shared/utils/format.util';
import {
  AuthScaffold,
  Button,
  CalendarIcon,
  ChipGroup,
  FieldGroup,
  MailIcon,
  TextField,
  UserIcon,
} from '../../../../shared/ui';

// ============================================================
// Bước 1: họ tên, giới tính, ngày sinh, email.
// ============================================================

export interface RegisterInfoValues {
  fullName: string;
  gender: Gender | null;
  birthDate: string;
  email: string;
}

export function RegisterInfoStep({
  values,
  onChange,
  onSubmit,
  onBack,
  errors,
  isSubmitting,
  progress,
}: {
  values: RegisterInfoValues;
  onChange: (patch: Partial<RegisterInfoValues>) => void;
  onSubmit: () => void;
  onBack: () => void;
  errors: Partial<Record<keyof RegisterInfoValues, string>> & { form?: string };
  isSubmitting: boolean;
  progress: { current: number; total: number; label?: string };
}) {
  const { t } = useTranslation();

  const genderOptions: { value: Gender; label: string }[] = [
    { value: 'male', label: t('gender.male') },
    { value: 'female', label: t('gender.female') },
    { value: 'other', label: t('gender.other') },
  ];

  const canSubmit =
    values.fullName.trim().length > 1 &&
    !!values.gender &&
    values.birthDate.length === 10 &&
    isValidEmail(values.email);

  return (
    <AuthScaffold
      onBack={onBack}
      progress={progress}
      heading={t('auth.register.info.heading')}
      subtitle={t('auth.register.info.subtitle')}
    >
      <FieldGroup>
        <TextField
          embedded
          label={t('auth.register.info.fullNameLabel')}
          leftIcon={<UserIcon size={20} color={IOS_COLORS.secondary} />}
          value={values.fullName}
          onChangeText={(fullName) => onChange({ fullName })}
          placeholder={t('auth.register.info.fullNamePlaceholder')}
          autoCapitalize="words"
          error={errors.fullName}
        />
        <TextField
          embedded
          label={t('auth.register.info.birthDateLabel')}
          leftIcon={<CalendarIcon size={20} color={IOS_COLORS.secondary} />}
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
          leftIcon={<MailIcon size={20} color={IOS_COLORS.secondary} />}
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

      <View className="mt-4">
        <ChipGroup
          label={t('gender.label')}
          options={genderOptions}
          value={values.gender}
          onChange={(gender) => onChange({ gender })}
          error={errors.gender}
        />
      </View>

      {!!errors.form && (
        <Text className="ml-1 mt-3 text-[13px] font-medium text-ios-red">{errors.form}</Text>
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
