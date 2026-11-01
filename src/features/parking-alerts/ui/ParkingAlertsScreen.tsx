import React, { useEffect, useState } from 'react';
import { Image, RefreshControl, ScrollView, View } from 'react-native';
import { formatShortDate, formatTime, useTranslation } from '../../../core/config/i18n';
import { useTheme } from '../../../core/config/theme';
import type { RootStackScreenProps } from '../../../core/navigation/navigation.types';
import type {
  ParkingAlert,
  ParkingAlertDetail,
  ParkingAlertStatus,
} from '../../../shared/services/parking-alert.service';
import { getApiErrorMessage } from '../../../shared/utils/api-error.util';
import {
  Appear,
  Badge,
  Button,
  EmptyState,
  FeatureCard,
  Group,
  ImageViewer,
  ListRow,
  NavigationHeader,
  PlateTag,
  PressableScale,
  ScreenContainer,
  SectionTitle,
  Segmented,
  Separator,
  showAlert,
  SkeletonRow,
  Text,
  useFeatureCardTheme,
} from '../../../shared/ui';
import type { BadgeTone } from '../../../shared/ui';
import { useParkingAlerts } from '../libs/use-parking-alerts';

const STATUS_TONE: Record<ParkingAlertStatus, BadgeTone> = {
  WARNED: 'warning',
  PENDING_REVIEW: 'info',
  RESOLVED_BY_USER: 'success',
  VEHICLE_LEFT: 'neutral',
  PENALIZED: 'danger',
  DISMISSED: 'neutral',
  UNIDENTIFIED: 'neutral',
};

const pct = (v: number) => `${Math.round(v * 100)}%`;

function useCountdown(deadline: string | null): number {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (!deadline) return;
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, [deadline]);
  return deadline ? Math.max(0, new Date(deadline).getTime() - now) : 0;
}

function useAlertText() {
  const { t } = useTranslation();
  return {
    summary: (a: ParkingAlert) =>
      a.reason === 'ANGLE' && a.detected
        ? t('parkingAlerts.summaryAngle', { deg: Math.round(a.detected.dTheta) })
        : a.reason
          ? t(`parkingAlerts.reason.${a.reason}`)
          : t('parkingAlerts.reason.UNKNOWN'),
    where: (a: ParkingAlert) =>
      a.gridRow !== null && a.gridCol !== null
        ? t('parkingAlerts.whereCell', { area: a.areaName, zone: a.zoneName, row: a.gridRow + 1, col: a.gridCol + 1 })
        : t('parkingAlerts.where', { area: a.areaName, zone: a.zoneName }),
  };
}

/** Nội dung thẻ cảnh báo đang mở - đọc màu từ kiểu thẻ người dùng chọn (useFeatureCardTheme). */
function ActiveAlertContent({
  alert,
  isChecking,
  onRecheck,
}: {
  alert: ParkingAlert;
  isChecking: boolean;
  onRecheck: () => void;
}) {
  const { t } = useTranslation();
  const card = useFeatureCardTheme();
  const text = useAlertText();
  const left = useCountdown(alert.deadlineAt);
  if (!card) return null;
  const minutes = Math.floor(left / 60000);
  const seconds = Math.floor((left % 60000) / 1000);

  return (
    <View className="px-5 pb-5 pt-5">
      <View className="flex-row items-center gap-2">
        {alert.plateText ? <PlateTag plate={alert.plateText} size="sm" /> : null}
        <Text className={['text-[14px]', card.muted].join(' ')}>{t('parkingAlerts.activeLabel')}</Text>
      </View>
      <Text className={['mt-3 text-[52px] font-bold leading-[56px] tracking-tighter', card.highlight].join(' ')}>
        {left === 0 ? t('parkingAlerts.expired') : `${minutes}:${String(seconds).padStart(2, '0')}`}
      </Text>
      <Text className={['text-[14px]', card.muted].join(' ')}>{t('parkingAlerts.countdownLabel')}</Text>
      <Text className={['mt-4 text-[17px] font-semibold tracking-tight', card.text].join(' ')}>
        {text.summary(alert)}
      </Text>
      <Text className={['mt-[2px] text-[14px] leading-[19px]', card.muted].join(' ')}>{text.where(alert)}</Text>
      {alert.points ? (
        <Text className={['mt-2 text-[14px] leading-[19px]', card.text].join(' ')}>
          {t('parkingAlerts.penalty', { points: Math.abs(alert.points) })}
        </Text>
      ) : null}
      {alert.forced ? (
        <Text className={['mt-1 text-[13px] leading-[18px]', card.muted].join(' ')}>{t('parkingAlerts.forced')}</Text>
      ) : null}
      <Button
        className="mt-5"
        title={isChecking ? t('parkingAlerts.rechecking') : t('parkingAlerts.recheck')}
        variant={card.primaryButton}
        isLoading={isChecking}
        onPress={onRecheck}
        fullWidth
      />
    </View>
  );
}

function Evidence({ detail }: { detail: ParkingAlertDetail }) {
  const { t } = useTranslation();
  const [view, setView] = useState<'camera' | 'top'>('camera');
  const [zoom, setZoom] = useState(false);
  const uri = view === 'camera' ? (detail.finalImage ?? detail.evidenceImage) : detail.evidenceBirdseye;
  if (!detail.evidenceImage && !detail.evidenceBirdseye) return null;
  return (
    <View className="mt-6">
      <SectionTitle title={t('parkingAlerts.evidenceTitle')} />
      {detail.evidenceBirdseye ? (
        <View className="mb-3">
          <Segmented
            value={view}
            onChange={setView}
            options={[
              { value: 'camera', label: t('parkingAlerts.viewCamera') },
              { value: 'top', label: t('parkingAlerts.viewTop') },
            ]}
          />
        </View>
      ) : null}
      {uri ? (
        <PressableScale onPress={() => setZoom(true)}>
          <Image source={{ uri }} className="aspect-[4/3] w-full rounded-[22px] bg-black" resizeMode="contain" />
        </PressableScale>
      ) : null}
      <Text className="mx-4 mt-2 text-[13px] leading-[18px] text-ios-secondary">{t('parkingAlerts.evidenceHint')}</Text>
      <ImageViewer visible={zoom} uri={uri ?? null} onClose={() => setZoom(false)} title={t('parkingAlerts.evidenceTitle')} />
    </View>
  );
}

// ============================================================
// Cảnh báo đậu xe: camera giám sát thấy xe đậu lệch so với ô → đồng hồ đếm ngược thời gian ân hạn,
// nút "Tôi đã chỉnh lại" để hệ thống chụp kiểm tra ngay, ảnh minh chứng + số đo, lịch sử.
// ============================================================
export function ParkingAlertsScreen({ navigation, route }: RootStackScreenProps<'ParkingAlerts'>) {
  const { t, language } = useTranslation();
  const { palette } = useTheme();
  const text = useAlertText();
  const [focusId, setFocusId] = useState<string | null>(route.params?.violationId ?? null);
  const { open, history, detail, shownId, isLoading, reload, recheck } = useParkingAlerts(focusId);
  const [isChecking, setIsChecking] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);

  useEffect(() => {
    if (route.params?.violationId) setFocusId(route.params.violationId);
  }, [route.params?.violationId]);

  const shown = [...open, ...history].find((a) => a.id === shownId) ?? null;

  const handleRecheck = async (alert: ParkingAlert) => {
    setIsChecking(true);
    try {
      const result = await recheck(alert.id);
      if (result.violation.status === 'RESOLVED_BY_USER') {
        showAlert(t('parkingAlerts.recheckOkTitle'), t('parkingAlerts.recheckOkBody'), undefined, { tone: 'success' });
      } else if (result.aligned) {
        showAlert(t('parkingAlerts.recheckAlmostTitle'), t('parkingAlerts.recheckAlmostBody'));
      } else if (result.currentDTheta !== null) {
        showAlert(t('parkingAlerts.recheckStillTitle'), t('parkingAlerts.recheckStillBody', { deg: Math.round(result.currentDTheta) }));
      } else {
        showAlert(t('parkingAlerts.recheckStillTitle'), t('parkingAlerts.recheckUnknown'));
      }
    } catch (error) {
      showAlert(t('common.error'), getApiErrorMessage(error, language), undefined, { tone: 'danger' });
    } finally {
      setIsChecking(false);
    }
  };

  const refresh = async () => {
    setIsRefreshing(true);
    try {
      await reload();
    } finally {
      setIsRefreshing(false);
    }
  };

  const at = (iso: string) =>
    t('parkingAlerts.at', { date: formatShortDate(new Date(iso), language), time: formatTime(new Date(iso), language) });

  return (
    <ScreenContainer>
      <NavigationHeader title={t('parkingAlerts.title')} onBack={() => navigation.goBack()} />
      <ScrollView
        contentContainerStyle={{ padding: 16, paddingBottom: 48 }}
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={isRefreshing} onRefresh={refresh} tintColor={palette.primary} />}
      >
        {isLoading ? (
          <Group>
            <SkeletonRow titleWidth="55%" subtitleWidth="70%" value />
            <SkeletonRow titleWidth="45%" subtitleWidth="60%" value last />
          </Group>
        ) : !shown ? (
          <Group>
            <EmptyState title={t('parkingAlerts.empty')} description={t('parkingAlerts.emptyDesc')} />
          </Group>
        ) : (
          <>
            <Appear index={0}>
              {shown.status === 'WARNED' ? (
                <FeatureCard variant="rings">
                  <ActiveAlertContent alert={shown} isChecking={isChecking} onRecheck={() => void handleRecheck(shown)} />
                </FeatureCard>
              ) : (
                <Group>
                  <View className="gap-1 px-4 py-4">
                    <Badge label={t(`parkingAlerts.status.${shown.status}`)} tone={STATUS_TONE[shown.status]} />
                    <Text className="mt-2 text-[18px] font-semibold tracking-tight text-ios-label">{text.summary(shown)}</Text>
                    <Text className="text-[14px] leading-[19px] text-ios-secondary">{text.where(shown)}</Text>
                    <Text className="text-[13px] text-ios-secondary">{at(shown.detectedAt)}</Text>
                  </View>
                </Group>
              )}
            </Appear>

            {shown.detected ? (
              <Appear index={1}>
                <SectionTitle title={t('parkingAlerts.measureTitle')} subtitle={t('parkingAlerts.measureSubtitle')} />
                <Group>
                  <ListRow title={t('parkingAlerts.angle')} value={`${shown.detected.dTheta.toFixed(1)}°`} />
                  <ListRow title={t('parkingAlerts.lateral')} value={pct(shown.detected.lateral)} />
                  <ListRow title={t('parkingAlerts.outside')} value={pct(shown.detected.outside)} />
                  <ListRow title={t('parkingAlerts.neighbor')} value={pct(shown.detected.neighbor)} />
                  <ListRow
                    title={t('parkingAlerts.level')}
                    value={shown.level ? t('parkingAlerts.levelValue', { level: shown.level, points: Math.abs(shown.points ?? 0) }) : '–'}
                    last
                  />
                </Group>
              </Appear>
            ) : null}

            {detail && detail.id === shown.id ? <Evidence detail={detail} /> : null}

            {history.length > 0 ? (
              <Appear index={2}>
                <SectionTitle title={t('parkingAlerts.historyTitle')} />
                <Group>
                  {history.map((a, index) => (
                    <React.Fragment key={a.id}>
                      <PressableScale onPress={() => setFocusId(a.id)}>
                        <View className="flex-row items-center gap-3 px-4 py-[12px]">
                          <View className="min-w-0 flex-1">
                            <Text numberOfLines={1} className="text-[16px] tracking-tight text-ios-label">
                              {text.summary(a)}
                            </Text>
                            <Text numberOfLines={1} className="mt-[2px] text-[13px] text-ios-secondary">
                              {at(a.detectedAt)}
                            </Text>
                          </View>
                          <Badge label={t(`parkingAlerts.status.${a.status}`)} tone={STATUS_TONE[a.status]} />
                        </View>
                      </PressableScale>
                      {index < history.length - 1 && <Separator />}
                    </React.Fragment>
                  ))}
                </Group>
              </Appear>
            ) : null}

            <Text className="mx-4 mt-4 text-[13px] leading-[18px] text-ios-secondary">{t('parkingAlerts.howItWorks')}</Text>
          </>
        )}
      </ScrollView>
    </ScreenContainer>
  );
}
