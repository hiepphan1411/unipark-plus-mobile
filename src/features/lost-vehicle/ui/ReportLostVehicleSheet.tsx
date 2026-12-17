import React, { useEffect, useState } from 'react';
import { View } from 'react-native';
import { useTranslation } from '../../../core/config/i18n';
import type { Vehicle } from '../../../shared/models/user.model';
import { Button, ChipGroup, Sheet, showAlert, Text, TextField } from '../../../shared/ui';

const DESCRIPTION_MIN = 10;
const PHONE = /^[0-9+ ]{9,15}$/;

export function ReportLostVehicleSheet({
  visible,
  vehicles,
  initialVehicleId,
  defaultPhone,
  isSubmitting,
  error,
  onClose,
  onSubmit,
}: {
  visible: boolean;
  vehicles: Vehicle[];
  initialVehicleId: number | null;
  defaultPhone: string;
  isSubmitting: boolean;
  error: string;
  onClose: () => void;
  onSubmit: (vehicleId: number, description: string, phone: string) => void;
}) {
  const { t } = useTranslation();
  const [vehicleId, setVehicleId] = useState<string | null>(null);
  const [description, setDescription] = useState('');
  const [phone, setPhone] = useState(defaultPhone);

  useEffect(() => {
    if (!visible) return;
    const preset = initialVehicleId ?? (vehicles.length === 1 ? vehicles[0].id : null);
    setVehicleId(preset !== null ? String(preset) : null);
    setDescription('');
    setPhone(defaultPhone);
  }, [visible, initialVehicleId, vehicles, defaultPhone]);

  const phoneOk = phone.trim().length === 0 || PHONE.test(phone.trim());
  const valid = vehicleId !== null && description.trim().length >= DESCRIPTION_MIN && phoneOk;

  const confirm = () => {
    if (!valid || vehicleId === null) return;
    showAlert(t('lostVehicle.report.confirmTitle'), t('lostVehicle.report.confirmDesc'), [
      { text: t('common.cancel'), style: 'cancel' },
      {
        text: t('lostVehicle.report.submit'),
        style: 'destructive',
        onPress: () => onSubmit(Number(vehicleId), description, phone),
      },
    ]);
  };

  return (
    <Sheet
      visible={visible}
      onClose={onClose}
      title={t('lostVehicle.report.title')}
      description={t('lostVehicle.report.desc')}
      footer={
        <Button
          title={t('lostVehicle.report.submit')}
          variant="destructive"
          disabled={!valid}
          isLoading={isSubmitting}
          onPress={confirm}
        />
      }
    >
      <View className="gap-4">
        {vehicles.length === 0 ? (
          <Text className="px-1 text-[15px] leading-[21px] text-ios-secondary">{t('lostVehicle.report.noVehicle')}</Text>
        ) : (
          <ChipGroup
            label={t('lostVehicle.report.vehicleLabel')}
            options={vehicles.map((v) => ({ value: String(v.id), label: v.plate }))}
            value={vehicleId}
            onChange={setVehicleId}
          />
        )}
        <TextField
          label={t('lostVehicle.report.descriptionLabel')}
          value={description}
          onChangeText={setDescription}
          placeholder={t('lostVehicle.report.descriptionPlaceholder')}
          maxLength={1000}
          multiline
          numberOfLines={4}
          style={{ minHeight: 96, textAlignVertical: 'top' }}
        />
        <TextField
          label={t('lostVehicle.report.phoneLabel')}
          value={phone}
          onChangeText={setPhone}
          keyboardType="phone-pad"
          maxLength={15}
          error={phoneOk ? error : t('lostVehicle.report.phoneInvalid')}
        />
      </View>
    </Sheet>
  );
}
