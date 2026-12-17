import React, { useCallback, useEffect, useState } from 'react';
import { View } from 'react-native';
import { useTranslation } from '../../../core/config/i18n';
import { useTheme } from '../../../core/config/theme';
import type { MainTabScreenProps } from '../../../core/navigation/navigation.types';
import { vehicleService } from '../../../shared/services/parking.service';
import { useAuthStore } from '../../../shared/store/auth.store';
import { useLoadingStore } from '../../../shared/store/loading.store';
import { getApiErrorMessage } from '../../../shared/utils/api-error.util';
import { isValidPlate } from '../../../shared/utils/format.util';
import type { Vehicle } from '../../../shared/models/user.model';
import {
  Appear,
  Badge,
  Button,
  CameraIcon,
  ChevronRightIcon,
  CollapsibleScreen,
  EditIcon,
  EmptyState,
  Group,
  GroupTitle,
  HeaderIconButton,
  ListRow,
  OptionCard,
  PlateTag,
  PlusIcon,
  PressableScale,
  Separator,
  Sheet,
  showAlert,
  Skeleton,
  SkeletonText,
  Text,
} from '../../../shared/ui';
import {
  DEFAULT_VEHICLE_VALUES,
  VehicleForm,
  useVehicleTypeOptions,
  type VehicleFormValues,
} from './components/VehicleForm';
import { MethodIcon, PlateScanFlow } from './components/PlateScanFlow';

type AddVehicleMethod = 'choose' | 'scan' | 'manual';

export function VehiclesScreen({ navigation }: MainTabScreenProps<'Vehicles'>) {
  const { t, language } = useTranslation();
  const { palette, ios } = useTheme();
  const isBypassMode = useAuthStore((s) => s.isBypassMode);
  const typeOptions = useVehicleTypeOptions();

  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [sheetOpen, setSheetOpen] = useState(false);
  const [addMethod, setAddMethod] = useState<AddVehicleMethod>('choose');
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
    setAddMethod('choose');
    setSheetOpen(true);
  };

  const saveVehicle = async (values: VehicleFormValues) => {
    setIsSaving(true);
    setFormError('');
    try {
      const created = await useLoadingStore
        .getState()
        .withLoading(
          () =>
            vehicleService.registerVehicle({
              plate: values.plate,
              vehicleType: values.vehicleType,
              brandName: values.brandName || undefined,
            }),
          t('common.loading')
        );
      setSheetOpen(false);
      setForm(DEFAULT_VEHICLE_VALUES);
      setAddMethod('choose');
      await load();
      showAlert(t('common.success'), t('vehicles.addSuccess', { plate: created.plate }), undefined, { tone: 'success' });
    } catch (err) {
      setFormError(getApiErrorMessage(err, language));
    } finally {
      setIsSaving(false);
    }
  };

  const handleManualSave = () => {
    if (!isValidPlate(form.plate)) {
      setFormError(
        form.plate.trim() ? t('vehicles.errors.plateInvalid') : t('vehicles.errors.plateRequired')
      );
      return;
    }
    void saveVehicle(form);
  };

  const handleSetDefault = async (vehicle: Vehicle) => {
    try {
      await useLoadingStore
        .getState()
        .withLoading(() => vehicleService.setDefaultVehicle(vehicle.id), t('common.loading'));
      await load();
    } catch (err) {
      showAlert(t('common.error'), getApiErrorMessage(err, language), undefined, { tone: 'danger' });
    }
  };

  const handleRemove = (vehicle: Vehicle) => {
    showAlert(vehicle.plate, t('vehicles.actions.removeConfirm'), [
      { text: t('common.cancel'), style: 'cancel' },
      {
        text: t('vehicles.actions.remove'),
        style: 'destructive',
        onPress: async () => {
          try {
            await useLoadingStore
              .getState()
              .withLoading(() => vehicleService.removeVehicle(vehicle.id), t('common.loading'));
            await load();
          } catch (err) {
            showAlert(t('common.error'), getApiErrorMessage(err, language), undefined, { tone: 'danger' });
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
        text: t('vehicles.actions.reportLost'),
        onPress: () => navigation.navigate('LostVehicles', { vehicleId: vehicle.id }),
      },
      {
        text: t('vehicles.actions.remove'),
        style: 'destructive' as const,
        onPress: () => handleRemove(vehicle),
      },
      { text: t('common.cancel'), style: 'cancel' as const },
    ];

    showAlert(vehicle.plate, t('vehicles.actions.title'), buttons);
  };

  return (
    <CollapsibleScreen
      title={t('vehicles.title')}
      eyebrow={t('vehicles.subtitle')}
      right={
        <HeaderIconButton onPress={openForm} accessibilityLabel={t('vehicles.addNew')}>
          <PlusIcon size={18} color={ios.label} strokeWidth={2.2} />
        </HeaderIconButton>
      }
    >
      <View className="px-4">
        {isLoading && vehicles.length === 0 ? (
          <Appear index={0}>
            <VehicleListSkeleton />
          </Appear>
        ) : vehicles.length === 0 ? (
          <Appear index={0}>
            <Group>
              <EmptyState
                title={t('vehicles.empty')}
                description={t('vehicles.emptyDesc')}
                action={<Button title={t('vehicles.addNew')} size="md" onPress={openForm} />}
              />
            </Group>
          </Appear>
        ) : (
          <Appear index={0}>
            <GroupTitle>{t('vehicles.listTitle', { count: vehicles.length })}</GroupTitle>
            <Group>
              {vehicles.map((vehicle, index) => (
                <React.Fragment key={vehicle.id}>
                  <PressableScale
                    onPress={() => openVehicleActions(vehicle)}
                    scaleTo={0.99}
                    dimTo={0.7}
                    className="active:bg-ios-ink/[0.05]"
                  >
                    <View className="flex-row items-center gap-3 px-4 py-[13px]">
                      <View className="min-w-0 flex-1">
                        <PlateTag plate={vehicle.plate} />
                        <Text numberOfLines={1} className="mt-[6px] text-[13.5px] text-ios-secondary">
                          {[typeLabel(vehicle.vehicleType), vehicle.brandName]
                            .filter(Boolean)
                            .join(', ')}
                        </Text>
                      </View>
                      {vehicle.isDefault && <Badge label={t('vehicles.default')} tone="success" />}
                      <ChevronRightIcon color={ios.tertiary} />
                    </View>
                  </PressableScale>
                  {index < vehicles.length - 1 && <Separator />}
                </React.Fragment>
              ))}
            </Group>
            <Text className="mx-4 mt-2 text-[13px] leading-[18px] text-ios-secondary">
              {t('vehicles.listHint')}
            </Text>
            <Group className="mt-6">
              <ListRow title={t('vehicles.reportLostRow')} onPress={() => navigation.navigate('LostVehicles')} last />
            </Group>
          </Appear>
        )}
      </View>

      <Sheet
        visible={sheetOpen}
        onClose={() => setSheetOpen(false)}
        title={t('vehicles.form.title')}
        description={t('vehicles.form.desc')}
        footer={
          addMethod === 'manual' ? (
            <Button
              title={t('vehicles.form.submit')}
              isLoading={isSaving}
              disabled={!form.plate.trim()}
              onPress={handleManualSave}
            />
          ) : undefined
        }
      >
        {addMethod === 'choose' && (
          <View className="gap-3">
            <OptionCard
              title={t('vehicles.scan.chooseAiOption')}
              subtitle={t('vehicles.scan.chooseAiOptionDesc')}
              leading={<MethodIcon><CameraIcon size={24} color={palette.primary} strokeWidth={1.8} /></MethodIcon>}
              trailing={<ChevronRightIcon color={ios.tertiary} />}
              onPress={() => setAddMethod('scan')}
            />
            <OptionCard
              title={t('vehicles.scan.chooseManualOption')}
              leading={<MethodIcon><EditIcon size={24} color={palette.primary} strokeWidth={1.8} /></MethodIcon>}
              trailing={<ChevronRightIcon color={ios.tertiary} />}
              onPress={() => setAddMethod('manual')}
            />
          </View>
        )}

        {addMethod === 'scan' && (
          <PlateScanFlow
            onConfirmed={saveVehicle}
            onManualFallback={() => setAddMethod('manual')}
            isSaving={isSaving}
            saveError={formError}
          />
        )}

        {addMethod === 'manual' && (
          <VehicleForm
            values={form}
            onChange={(patch) => {
              setForm((current) => ({ ...current, ...patch }));
              setFormError('');
            }}
            errors={{ plate: formError }}
          />
        )}
      </Sheet>
    </CollapsibleScreen>
  );
}

/** Giữ chỗ danh sách xe lúc tải lần đầu - cùng khung với dòng xe (biển số + loại xe). */
function VehicleListSkeleton() {
  const rows = ['52%', '40%'] as const;

  return (
    <>
      <SkeletonText size={13} width={90} className="mx-4 mb-[7px] mt-[26px]" />
      <Group>
        {rows.map((width, index) => (
          <React.Fragment key={width}>
            <View className="px-4 py-[13px]">
              <Skeleton width={112} height={28} radius={7} />
              <SkeletonText size={13.5} width={width} className="mt-[6px]" />
            </View>
            {index < rows.length - 1 && <Separator />}
          </React.Fragment>
        ))}
      </Group>
    </>
  );
}
