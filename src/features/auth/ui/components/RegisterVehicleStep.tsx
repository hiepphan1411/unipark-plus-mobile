import React from 'react';
import { Text } from 'react-native';
import { useTranslation } from '../../../../core/config/i18n';
import { useTheme } from '../../../../core/config/theme';
import { AuthScaffold, Button, TextButton } from '../../../../shared/ui';
import {
  VehicleForm,
  type VehicleFormValues,
} from '../../../vehicles/ui/components/VehicleForm';

// ============================================================
// Bước 3: khai báo xe gửi, có thể bỏ qua để làm sau.
// ============================================================

export function RegisterVehicleStep({
  values,
  onChange,
  onSubmit,
  onSkip,
  error,
  isSubmitting,
  progress,
}: {
  values: VehicleFormValues;
  onChange: (patch: Partial<VehicleFormValues>) => void;
  onSubmit: () => void;
  onSkip: () => void;
  error?: string;
  isSubmitting: boolean;
  progress: { current: number; total: number; label?: string };
}) {
  const { t } = useTranslation();
  const { isGlass } = useTheme();

  return (
    <AuthScaffold
      progress={progress}
      heading={t('auth.register.vehicle.heading')}
      subtitle={t('auth.register.vehicle.subtitle')}
      footer={
        <TextButton
          title={t('auth.register.vehicle.skip')}
          tone="muted"
          onPress={onSkip}
          className="items-center"
        />
      }
    >
      <VehicleForm values={values} onChange={onChange} errors={{ plate: error }} />

      <Button
        title={t('auth.register.vehicle.submit')}
        isLoading={isSubmitting}
        disabled={!values.plate.trim()}
        onPress={onSubmit}
        className="mt-5"
      />

      <Text
        className={[
          'mt-3 px-1 text-center text-[12.5px] leading-[18px]',
          isGlass ? 'text-white/55' : 'text-ios-secondary',
        ].join(' ')}
      >
        {t('vehicles.form.desc')}
      </Text>
    </AuthScaffold>
  );
}
