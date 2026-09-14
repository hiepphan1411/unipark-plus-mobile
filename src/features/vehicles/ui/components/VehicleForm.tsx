import React from 'react';
import { View } from 'react-native';
import { useTranslation } from '../../../../core/config/i18n';
import { IOS_COLORS, useTheme } from '../../../../core/config/theme';
import type { VehicleType } from '../../../../shared/models/user.model';
import {
  BikeIcon,
  CardIcon,
  ChipGroup,
  FieldGroup,
  TextField,
} from '../../../../shared/ui';

// ============================================================
// Form khai báo phương tiện, dùng ở 2 nơi: bước 3 của đăng ký và
// bảng "Thêm xe" trong màn Xe của tôi.
// ============================================================

export interface VehicleFormValues {
  plate: string;
  brandName: string;
  vehicleType: VehicleType;
}

export const DEFAULT_VEHICLE_VALUES: VehicleFormValues = {
  plate: '',
  brandName: '',
  vehicleType: 'motorbike',
};

/** Nhãn hiển thị của từng loại xe, khai báo một chỗ để dùng lại ở danh sách xe. */
export function useVehicleTypeOptions(): { value: VehicleType; label: string }[] {
  const { t } = useTranslation();
  return [
    { value: 'motorbike', label: t('vehicles.types.motorbike') },
    { value: 'electric_motorbike', label: t('vehicles.types.electricMotorbike') },
    { value: 'car', label: t('vehicles.types.car') },
  ];
}

export function VehicleForm({
  values,
  onChange,
  errors,
}: {
  values: VehicleFormValues;
  onChange: (patch: Partial<VehicleFormValues>) => void;
  errors?: { plate?: string };
}) {
  const { t } = useTranslation();
  const { isGlass } = useTheme();
  const typeOptions = useVehicleTypeOptions();

  const iconColor = isGlass ? 'rgba(255,255,255,0.6)' : IOS_COLORS.secondary;

  return (
    <View>
      <FieldGroup>
        <TextField
          embedded
          label={t('vehicles.form.plateLabel')}
          leftIcon={<BikeIcon size={20} color={iconColor} />}
          value={values.plate}
          onChangeText={(plate) => onChange({ plate: plate.toUpperCase() })}
          placeholder={t('vehicles.form.platePlaceholder')}
          autoCapitalize="characters"
          autoCorrect={false}
          error={errors?.plate}
        />
        <TextField
          embedded
          label={t('vehicles.form.brandLabel')}
          leftIcon={<CardIcon size={20} color={iconColor} />}
          value={values.brandName}
          onChangeText={(brandName) => onChange({ brandName })}
          placeholder={t('vehicles.form.brandPlaceholder')}
        />
      </FieldGroup>

      <View className="mt-4">
        <ChipGroup
          label={t('vehicles.form.typeLabel')}
          options={typeOptions}
          value={values.vehicleType}
          onChange={(vehicleType) => onChange({ vehicleType })}
        />
      </View>
    </View>
  );
}
