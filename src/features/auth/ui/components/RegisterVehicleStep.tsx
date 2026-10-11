import React, { useState } from 'react';
import { View } from 'react-native';
import { useTranslation } from '../../../../core/config/i18n';
import { useTheme } from '../../../../core/config/theme';
import {
  AuthScaffold,
  Button,
  CameraIcon,
  ChevronRightIcon,
  EditIcon,
  OptionCard,
  Text,
  TextButton,
} from '../../../../shared/ui';
import {
  MethodIcon,
  PlateScanFlow,
} from '../../../vehicles/ui/components/PlateScanFlow';
import {
  VehicleForm,
  type VehicleFormValues,
} from '../../../vehicles/ui/components/VehicleForm';

// ============================================================
// Bước 3: khai báo xe, có thể bỏ qua để làm sau. Cho chọn giữa chụp/chọn
// ảnh để AI tự nhận diện biển số, hoặc nhập tay như trước.
// ============================================================

type VehicleMethod = 'choose' | 'scan' | 'manual';

export function RegisterVehicleStep({
  values,
  onChange,
  onSubmit,
  onSubmitScanned,
  onSkip,
  error,
  isSubmitting,
  progress,
}: {
  values: VehicleFormValues;
  onChange: (patch: Partial<VehicleFormValues>) => void;
  onSubmit: () => void;
  onSubmitScanned: (values: VehicleFormValues) => void | Promise<void>;
  onSkip: () => void;
  error?: string;
  isSubmitting: boolean;
  progress: { current: number; total: number; label?: string };
}) {
  const { t } = useTranslation();
  const { palette, ios } = useTheme();
  const iconColor = palette.primary;
  const [method, setMethod] = useState<VehicleMethod>('choose');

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
      {method === 'choose' && (
        <View className="gap-3">
          <OptionCard
            title={t('vehicles.scan.chooseAiOption')}
            subtitle={t('vehicles.scan.chooseAiOptionDesc')}
            leading={
              <MethodIcon>
                <CameraIcon size={24} color={iconColor} strokeWidth={1.8} />
              </MethodIcon>
            }
            trailing={<ChevronRightIcon color={ios.tertiary} />}
            onPress={() => setMethod('scan')}
          />
          <OptionCard
            title={t('vehicles.scan.chooseManualOption')}
            leading={
              <MethodIcon>
                <EditIcon size={24} color={iconColor} strokeWidth={1.8} />
              </MethodIcon>
            }
            trailing={<ChevronRightIcon color={ios.tertiary} />}
            onPress={() => setMethod('manual')}
          />
        </View>
      )}

      {method === 'scan' && (
        <PlateScanFlow
          onConfirmed={onSubmitScanned}
          onManualFallback={() => setMethod('manual')}
          isSaving={isSubmitting}
          saveError={error}
        />
      )}

      {method === 'manual' && (
        <>
          <VehicleForm values={values} onChange={onChange} errors={{ plate: error }} />

          <Button
            title={t('auth.register.vehicle.submit')}
            isLoading={isSubmitting}
            disabled={!values.plate.trim()}
            onPress={onSubmit}
            className="mt-5"
          />
        </>
      )}

      <Text className="mt-3 px-4 text-center text-[13px] leading-[18px] text-ios-secondary">
        {t('vehicles.form.desc')}
      </Text>
    </AuthScaffold>
  );
}
