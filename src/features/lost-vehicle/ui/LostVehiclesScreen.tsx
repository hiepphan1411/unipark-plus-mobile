import React, { useState } from 'react';
import { RefreshControl, ScrollView, View } from 'react-native';
import { formatShortDate, formatTime, useTranslation } from '../../../core/config/i18n';
import { useTheme } from '../../../core/config/theme';
import type { RootStackScreenProps } from '../../../core/navigation/navigation.types';
import { useAuthStore } from '../../../shared/store/auth.store';
import { useLoadingStore } from '../../../shared/store/loading.store';
import { getApiErrorMessage } from '../../../shared/utils/api-error.util';
import type { LostVehicleReport, LostVehicleStatus } from '../../../shared/models/user.model';
import {
  Appear,
  Badge,
  Button,
  EmptyState,
  Group,
  GroupTitle,
  NavigationHeader,
  PlateTag,
  ScreenContainer,
  Separator,
  showAlert,
  Skeleton,
  Text,
  type BadgeTone,
} from '../../../shared/ui';
import { isOpenReport, useMyLostReports } from '../libs/use-my-lost-reports';
import { ReportLostVehicleSheet } from './ReportLostVehicleSheet';

const STATUS_TONE: Record<LostVehicleStatus, BadgeTone> = {
  OPEN: 'danger',
  INVESTIGATING: 'warning',
  FOUND: 'success',
  CONFIRMED_LOST: 'danger',
  CANCELLED: 'neutral',
};

export function LostVehiclesScreen({ navigation, route }: RootStackScreenProps<'LostVehicles'>) {
  const { t, language } = useTranslation();
  const { ios } = useTheme();
  const phoneNumber = useAuthStore((s) => s.user?.phoneNumber ?? '');
  const { reports, vehicles, isLoading, isRefreshing, loadFailed, refresh, report, cancel, isBypassMode } =
    useMyLostReports();
  const presetVehicleId = route.params?.vehicleId ?? null;
  const [sheetOpen, setSheetOpen] = useState(presetVehicleId !== null);
  const [sheetError, setSheetError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const openReports = reports.filter(isOpenReport);
  const closedReports = reports.filter((r) => !isOpenReport(r));

  const openSheet = () => {
    if (isBypassMode) {
      showAlert(t('lostVehicle.title'), t('lostVehicle.bypass'));
      return;
    }
    setSheetError('');
    setSheetOpen(true);
  };

  const submit = async (vehicleId: number, description: string, phone: string) => {
    setIsSubmitting(true);
    setSheetError('');
    try {
      const created = await report(vehicleId, description, phone);
      setSheetOpen(false);
      showAlert(
        t('lostVehicle.report.successTitle', { code: created.code }),
        t(created.holdActive ? 'lostVehicle.report.successHeld' : 'lostVehicle.report.successLeft'),
        undefined,
        { tone: 'success' }
      );
    } catch (err) {
      setSheetError(getApiErrorMessage(err, language));
    } finally {
      setIsSubmitting(false);
    }
  };

  const confirmCancel = (item: LostVehicleReport) => {
    showAlert(t('lostVehicle.cancel.title', { code: item.code }), t('lostVehicle.cancel.desc'), [
      { text: t('common.cancel'), style: 'cancel' },
      {
        text: t('lostVehicle.cancel.confirm'),
        style: 'destructive',
        onPress: async () => {
          try {
            await useLoadingStore.getState().withLoading(() => cancel(item.id), t('common.loading'));
          } catch (err) {
            showAlert(t('common.error'), getApiErrorMessage(err, language), undefined, { tone: 'danger' });
          }
        },
      },
    ]);
  };

  const formatAt = (iso: string) => {
    const date = new Date(iso);
    return `${formatTime(date, language)}, ${formatShortDate(date, language)}`;
  };

  return (
    <ScreenContainer>
      <NavigationHeader title={t('lostVehicle.title')} subtitle={t('lostVehicle.subtitle')} onBack={() => navigation.goBack()} />

      <ScrollView
        contentContainerStyle={{ paddingTop: 8, paddingBottom: 48, paddingHorizontal: 16 }}
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={isRefreshing} onRefresh={refresh} tintColor={ios.secondary} />}
      >
        <Appear index={0}>
          <Button title={t('lostVehicle.report.open')} variant="destructive" onPress={openSheet} />
          <Text className="mx-4 mt-2 text-[13px] leading-[18px] text-ios-secondary">{t('lostVehicle.hint')}</Text>
        </Appear>

        {isLoading && reports.length === 0 ? (
          <View className="mt-6">
            <Skeleton width="100%" height={120} radius={20} />
          </View>
        ) : loadFailed && reports.length === 0 ? (
          <Group className="mt-6">
            <EmptyState
              title={t('lostVehicle.loadFailed')}
              action={<Button title={t('common.retry')} size="md" onPress={refresh} />}
            />
          </Group>
        ) : reports.length === 0 ? (
          <Group className="mt-6">
            <EmptyState title={t('lostVehicle.empty')} description={t('lostVehicle.emptyDesc')} />
          </Group>
        ) : (
          <>
            {openReports.length > 0 && (
              <Appear index={1}>
                <GroupTitle>{t('lostVehicle.openTitle')}</GroupTitle>
                {openReports.map((item) => (
                  <ReportCard key={item.id} item={item} formatAt={formatAt} onCancel={() => confirmCancel(item)} />
                ))}
              </Appear>
            )}
            {closedReports.length > 0 && (
              <Appear index={2}>
                <GroupTitle>{t('lostVehicle.closedTitle')}</GroupTitle>
                {closedReports.map((item) => (
                  <ReportCard key={item.id} item={item} formatAt={formatAt} />
                ))}
              </Appear>
            )}
          </>
        )}
      </ScrollView>

      <ReportLostVehicleSheet
        visible={sheetOpen}
        vehicles={vehicles}
        initialVehicleId={presetVehicleId}
        defaultPhone={phoneNumber ?? ''}
        isSubmitting={isSubmitting}
        error={sheetError}
        onClose={() => setSheetOpen(false)}
        onSubmit={submit}
      />
    </ScreenContainer>
  );
}

function ReportCard({
  item,
  formatAt,
  onCancel,
}: {
  item: LostVehicleReport;
  formatAt: (iso: string) => string;
  onCancel?: () => void;
}) {
  const { t } = useTranslation();
  return (
    <Group className="mb-4">
      <View className="gap-2 px-4 py-[13px]">
        <View className="flex-row items-center justify-between gap-3">
          <PlateTag plate={item.plate} />
          <Badge label={item.statusLabel} tone={STATUS_TONE[item.status]} />
        </View>
        <Text className="text-[13.5px] text-ios-secondary">
          {t('lostVehicle.card.meta', { code: item.code, at: formatAt(item.createdAt) })}
        </Text>
        <Text className="text-[15px] leading-[21px] text-ios-label">{item.sessionStateLabel}</Text>
        {item.assignedName && (
          <Text className="text-[14px] text-ios-secondary">
            {t('lostVehicle.card.assigned', { name: item.assignedName })}
          </Text>
        )}
        {item.resolution && (
          <Text className="text-[14.5px] leading-[20px] text-ios-label">
            {t('lostVehicle.card.resolution', { text: item.resolution })}
          </Text>
        )}
      </View>
      <Separator />
      <View className="gap-2.5 px-4 py-[13px]">
        {item.events.map((event) => (
          <View key={event.id} className="flex-row gap-3">
            <Text className="w-[92px] text-[13px] text-ios-secondary">{formatAt(event.createdAt)}</Text>
            <View className="min-w-0 flex-1">
              <Text className="text-[14px] text-ios-label">{event.actionLabel}</Text>
              {!!event.note && <Text className="text-[13px] text-ios-secondary">{event.note}</Text>}
            </View>
          </View>
        ))}
      </View>
      {onCancel && (
        <>
          <Separator />
          <View className="px-4 py-3">
            <Button title={t('lostVehicle.cancel.open')} variant="neutral" size="md" onPress={onCancel} />
          </View>
        </>
      )}
    </Group>
  );
}
