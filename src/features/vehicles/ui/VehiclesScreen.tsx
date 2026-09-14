import React, { useCallback, useEffect, useState } from 'react';
import { Alert, Text, View } from 'react-native';
import { useTranslation } from '../../../core/config/i18n';
import { IOS_COLORS, useTheme } from '../../../core/config/theme';
import type { MainTabScreenProps } from '../../../core/navigation/navigation.types';
import { vehicleService } from '../../../shared/services/parking.service';
import { useAuthStore } from '../../../shared/store/auth.store';
import { getApiErrorMessage } from '../../../shared/utils/api-error.util';
import { isValidPlate } from '../../../shared/utils/format.util';
import type { Vehicle } from '../../../shared/models/user.model';
import {
  Appear,
  Badge,
  BikeIcon,
  Button,
  CollapsibleScreen,
  EmptyState,
  Group,
  GroupTitle,
  HeaderIconButton,
  ListRow,
  PlusIcon,
  Sheet,
} from '../../../shared/ui';
import {
  DEFAULT_VEHICLE_VALUES,
  VehicleForm,
  useVehicleTypeOptions,
  type VehicleFormValues,
} from './components/VehicleForm';

// ============================================================
// Xe của tôi: danh sách xe đã khai báo, thêm xe mới, đặt xe mặc định
// và gỡ xe khỏi tài khoản.
// ============================================================

export function VehiclesScreen({}: MainTabScreenProps<'Vehicles'>) {
  const { t, language } = useTranslation();
  const { palette, isGlass } = useTheme();
  const isBypassMode = useAuthStore((s) => s.isBypassMode);
  const typeOptions = useVehicleTypeOptions();

  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [sheetOpen, setSheetOpen] = useState(false);
  const [form, setForm] = useState<VehicleFormValues>(DEFAULT_VEHICLE_VALUES);
  const [formError, setFormError] = useState('');
  const [isSaving, setIsSaving] = useState(false);

  const load = useCallback(async () => {
    if (isBypassMode) {
      setIsLoading(false);
      return;
    }
    try {
      setVehicles(await vehicleService.listMyVehicles());
    } catch {
      // Danh sách rỗng kèm nút thêm xe vẫn là trạng thái dùng được khi mất mạng.
    } finally {
      setIsLoading(false);
    }
  }, [isBypassMode]);

  useEffect(() => {
    void load();
  }, [load]);

  const typeLabel = (type: Vehicle['vehicleType']) =>
    typeOptions.find((option) => option.value === type)?.label ??
    t('vehicles.types.motorbike');

  const openForm = () => {
    setForm(DEFAULT_VEHICLE_VALUES);
    setFormError('');
    setSheetOpen(true);
  };

  const handleSave = async () => {
    if (!isValidPlate(form.plate)) {
      setFormError(
        form.plate.trim() ? t('vehicles.errors.plateInvalid') : t('vehicles.errors.plateRequired')
      );
      return;
    }

    setIsSaving(true);
    setFormError('');
    try {
      const created = await vehicleService.registerVehicle({
        plate: form.plate,
        vehicleType: form.vehicleType,
        brandName: form.brandName || undefined,
      });
      setSheetOpen(false);
      setForm(DEFAULT_VEHICLE_VALUES);
      await load();
      Alert.alert(t('common.success'), t('vehicles.addSuccess', { plate: created.plate }));
    } catch (err) {
      setFormError(getApiErrorMessage(err, language));
    } finally {
      setIsSaving(false);
    }
  };

  const handleSetDefault = async (vehicle: Vehicle) => {
    try {
      await vehicleService.setDefaultVehicle(vehicle.id);
      await load();
    } catch (err) {
      Alert.alert(t('common.error'), getApiErrorMessage(err, language));
    }
  };

  const handleRemove = (vehicle: Vehicle) => {
    Alert.alert(vehicle.plate, t('vehicles.actions.removeConfirm'), [
      { text: t('common.cancel'), style: 'cancel' },
      {
        text: t('vehicles.actions.remove'),
        style: 'destructive',
        onPress: async () => {
          try {
            await vehicleService.removeVehicle(vehicle.id);
            await load();
          } catch (err) {
            Alert.alert(t('common.error'), getApiErrorMessage(err, language));
          }
        },
      },
    ]);
  };

  /** Một lần chạm mở đủ các thao tác của xe - không giấu sau thao tác nhấn giữ. */
  const openVehicleActions = (vehicle: Vehicle) => {
    const buttons = [
      ...(vehicle.isDefault
        ? []
        : [
            {
              text: t('vehicles.actions.setDefault'),
              onPress: () => {
                void handleSetDefault(vehicle);
              },
            },
          ]),
      {
        text: t('vehicles.actions.remove'),
        style: 'destructive' as const,
        onPress: () => handleRemove(vehicle),
      },
      { text: t('common.cancel'), style: 'cancel' as const },
    ];

    Alert.alert(vehicle.plate, t('vehicles.actions.title'), buttons);
  };

  return (
    <CollapsibleScreen
      title={t('vehicles.title')}
      eyebrow={t('vehicles.subtitle')}
      right={
        <HeaderIconButton onPress={openForm}>
          <PlusIcon
            size={18}
            color={isGlass ? '#ffffff' : palette.primary}
            strokeWidth={2.4}
          />
        </HeaderIconButton>
      }
    >
      <View className="px-4">
        <Appear index={0}>
          <Button
            title={t('vehicles.addNew')}
            leftIcon={
              <PlusIcon
                size={16}
                color={isGlass ? palette.glassDeep : palette.onPrimary}
                strokeWidth={2.4}
              />
            }
            onPress={openForm}
          />
        </Appear>

        {vehicles.length === 0 ? (
          <Appear index={1}>
            <EmptyState
              icon={
                <BikeIcon
                  size={26}
                  color={isGlass ? '#ffffff' : palette.primary}
                  strokeWidth={1.9}
                />
              }
              title={isLoading ? t('common.loading') : t('vehicles.empty')}
              description={isLoading ? undefined : t('vehicles.subtitle')}
            />
          </Appear>
        ) : (
          <Appear index={1}>
            <GroupTitle>{t('vehicles.listTitle', { count: vehicles.length })}</GroupTitle>
            <Group>
              {vehicles.map((vehicle, index) => (
                <ListRow
                  key={vehicle.id}
                  tint={vehicle.isDefault ? palette.primary : IOS_COLORS.gray}
                  icon={<BikeIcon size={17} color="#ffffff" strokeWidth={2} />}
                  title={vehicle.plate}
                  subtitle={`${typeLabel(vehicle.vehicleType)}${
                    vehicle.brandName ? ` · ${vehicle.brandName}` : ''
                  }`}
                  rightSlot={
                    vehicle.isDefault ? (
                      <Badge label={t('vehicles.default')} tone="success" />
                    ) : undefined
                  }
                  onPress={() => openVehicleActions(vehicle)}
                  last={index === vehicles.length - 1}
                />
              ))}
            </Group>
          </Appear>
        )}

        <Text
          className={[
            'mt-5 px-1 text-[12px] leading-[17px]',
            isGlass ? 'text-white/40' : 'text-ios-tertiary',
          ].join(' ')}
        >
          {t('vehicles.form.desc')}
        </Text>
      </View>

      <Sheet
        visible={sheetOpen}
        onClose={() => setSheetOpen(false)}
        title={t('vehicles.form.title')}
        description={t('vehicles.form.desc')}
        footer={
          <Button
            title={t('vehicles.form.submit')}
            isLoading={isSaving}
            disabled={!form.plate.trim()}
            onPress={handleSave}
          />
        }
      >
        <VehicleForm
          values={form}
          onChange={(patch) => {
            setForm((current) => ({ ...current, ...patch }));
            setFormError('');
          }}
          errors={{ plate: formError }}
        />
      </Sheet>
    </CollapsibleScreen>
  );
}
