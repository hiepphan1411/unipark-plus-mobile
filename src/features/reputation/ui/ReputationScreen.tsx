import React, { useMemo, useState } from 'react';
import { Alert, Image, RefreshControl, Text, View } from 'react-native';
import { formatShortDate, formatTime, useTranslation } from '../../../core/config/i18n';
import { IOS_COLORS, useTheme } from '../../../core/config/theme';
import type { MainTabScreenProps } from '../../../core/navigation/navigation.types';
import {
  COMPLAINABLE_EVENT_TYPES,
  type ComplaintStatus,
  type ReputationEntry,
} from '../../../shared/services/reputation.service';
import { useAuthStore } from '../../../shared/store/auth.store';
import { getApiErrorMessage } from '../../../shared/utils/api-error.util';
import {
  Appear,
  AwardIcon,
  Badge,
  Button,
  CheckIcon,
  ChevronRightIcon,
  CollapsibleScreen,
  DocIcon,
  EmptyState,
  Group,
  GroupTitle,
  LeafIcon,
  PressableScale,
  ProgressRing,
  SectionTitle,
  Separator,
  ShieldIcon,
  Sheet,
  StatTile,
  TextButton,
  TextField,
  WarnIcon,
  useMutedIconColor,
} from '../../../shared/ui';
import type { BadgeTone } from '../../../shared/ui';
import { MAX_REPUTATION_SCORE, reputationEventTitleKey, resolveRank } from '../libs/reputation.demo';
import { useReputation } from '../libs/use-reputation';

const STATUS_TONE: Record<ComplaintStatus, BadgeTone> = {
  PENDING: 'warning',
  ESCALATED: 'info',
  ACCEPTED: 'success',
  REJECTED: 'danger',
};

// ============================================================
// Sổ uy tín: điểm hiện tại vẽ thành vòng tiến trình, số vi phạm 30 ngày, mẹo giữ
// điểm, nhật ký cộng/trừ (chạm vào vi phạm để khiếu nại) và khiếu nại của tôi.
// ============================================================

export function ReputationScreen({}: MainTabScreenProps<'Reputation'>) {
  const { t, language } = useTranslation();
  const { palette, isGlass } = useTheme();
  const mutedIcon = useMutedIconColor();
  const user = useAuthStore((s) => s.user);
  const {
    summary,
    events,
    complaints,
    complaintByEventId,
    hasMore,
    isLoadingMore,
    reload,
    loadMore,
    submitComplaint,
  } = useReputation();

  const [isRefreshing, setIsRefreshing] = useState(false);
  const [target, setTarget] = useState<ReputationEntry | null>(null);
  const [complaint, setComplaint] = useState('');
  const [complaintError, setComplaintError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const refresh = async () => {
    setIsRefreshing(true);
    try {
      await reload();
    } finally {
      setIsRefreshing(false);
    }
  };

  const openComplaint = (event: ReputationEntry) => {
    setTarget(event);
    setComplaint('');
    setComplaintError('');
  };

  const handleSendComplaint = async () => {
    if (!target) return;
    if (!complaint.trim()) {
      setComplaintError(t('reputation.complaint.errorEmpty'));
      return;
    }
    setIsSubmitting(true);
    try {
      await submitComplaint(target.id, complaint.trim());
      setTarget(null);
      Alert.alert(t('common.success'), t('reputation.complaint.success'));
    } catch (error) {
      setComplaintError(getApiErrorMessage(error, language));
    } finally {
      setIsSubmitting(false);
    }
  };

  // Ưu tiên điểm từ /reputation/me, hồ sơ đăng nhập có thể đã cũ
  const score = summary?.diemUyTin ?? user?.reputationPoint ?? 0;
  const rank = useMemo(() => resolveRank(score), [score]);
  const eventTitle = (event: ReputationEntry) => t(reputationEventTitleKey(event.loaiSuKien));

  const primaryText = isGlass ? 'text-white' : 'text-ios-label';
  const secondaryText = isGlass ? 'text-white/50' : 'text-ios-secondary';

  return (
    <CollapsibleScreen
      title={t('reputation.title')}
      eyebrow={t('reputation.subtitle')}
      refreshControl={
        <RefreshControl
          refreshing={isRefreshing}
          onRefresh={refresh}
          tintColor={isGlass ? '#ffffff' : palette.primary}
        />
      }
    >
      <View className="px-4">
        {/* Vòng điểm */}
        <Appear index={0}>
          <Group>
            <View className="items-center px-4 pb-5 pt-6">
              <ProgressRing
                progress={Math.min(1, score / MAX_REPUTATION_SCORE)}
                size={148}
                thickness={12}
              >
                <Text
                  className={[
                    'text-[44px] font-extrabold leading-[48px] tracking-tighter',
                    primaryText,
                  ].join(' ')}
                >
                  {score}
                </Text>
                <Text
                  className={['mt-[-2px] text-[12.5px] font-semibold', secondaryText].join(' ')}
                >
                  / {MAX_REPUTATION_SCORE}
                </Text>
              </ProgressRing>

              <View
                className={[
                  'mt-4 flex-row items-center gap-[7px] rounded-full px-[13px] py-[7px]',
                  isGlass ? 'border-[0.5px] border-white/25 bg-white/[0.14]' : 'bg-primary/10',
                ].join(' ')}
              >
                <AwardIcon
                  size={15}
                  color={isGlass ? palette.primaryLight : palette.primary}
                  strokeWidth={2}
                />
                <Text
                  className={[
                    'text-[13px] font-bold tracking-tight',
                    isGlass ? 'text-white' : 'text-primary',
                  ].join(' ')}
                >
                  {t(rank.labelKey)}
                </Text>
              </View>

              <Text
                className={[
                  'mt-3 text-center text-[12.5px] leading-[18px]',
                  isGlass ? 'text-white/55' : 'text-ios-secondary',
                ].join(' ')}
              >
                {rank.next
                  ? t('reputation.toNextRank', {
                      points: Math.max(0, rank.next.missing),
                      rank: t(rank.next.labelKey),
                    })
                  : t('reputation.maxRank')}
              </Text>
            </View>

            <Separator />

            <View className="flex-row items-center gap-[9px] px-4 py-[13px]">
              <ShieldIcon
                size={16}
                color={isGlass ? palette.primaryLight : palette.primary}
                strokeWidth={2}
              />
              <Text
                className={[
                  'min-w-0 flex-1 text-[12.5px] leading-[17px]',
                  isGlass ? 'text-white/65' : 'text-ios-secondary',
                ].join(' ')}
              >
                {t('reputation.benefit')}
              </Text>
            </View>
          </Group>
        </Appear>

        {/* Số vi phạm theo mức trong 30 ngày - lấy từ /reputation/me */}
        <Appear index={1}>
          <View className="mt-3 flex-row gap-[10px]">
            <StatTile
              icon={<WarnIcon size={17} color={IOS_COLORS.orange} strokeWidth={2.1} />}
              value={summary?.viPham.mucNhe ?? 0}
              label={t('reputation.stats.minor')}
              hint={t('reputation.stats.window', { days: summary?.soNgayThongKe ?? 30 })}
              tone="warning"
            />
            <StatTile
              icon={<WarnIcon size={17} color={IOS_COLORS.red} strokeWidth={2.1} />}
              value={summary?.viPham.mucTrungBinh ?? 0}
              label={t('reputation.stats.moderate')}
              hint={t('reputation.stats.window', { days: summary?.soNgayThongKe ?? 30 })}
              tone="danger"
            />
            <StatTile
              icon={<WarnIcon size={17} color={IOS_COLORS.red} strokeWidth={2.4} />}
              value={summary?.viPham.mucNghiemTrong ?? 0}
              label={t('reputation.stats.severe')}
              hint={t('reputation.stats.window', { days: summary?.soNgayThongKe ?? 30 })}
              tone="danger"
            />
          </View>
        </Appear>

        {/* Mẹo giữ điểm */}
        <Appear index={2}>
          <GroupTitle>{t('reputation.tipsTitle')}</GroupTitle>
          <Group>
            <View className="gap-[13px] p-4">
              {(['one', 'two', 'three'] as const).map((key) => (
                <View key={key} className="flex-row items-center gap-[10px]">
                  <View
                    className={[
                      'h-[20px] w-[20px] items-center justify-center rounded-full',
                      isGlass ? 'bg-white/20' : 'bg-primary/[0.12]',
                    ].join(' ')}
                  >
                    <CheckIcon
                      size={12}
                      color={isGlass ? '#ffffff' : palette.primary}
                      strokeWidth={3}
                    />
                  </View>
                  <Text
                    className={[
                      'min-w-0 flex-1 text-[13.5px] leading-[18px]',
                      isGlass ? 'text-white/75' : 'text-ios-label',
                    ].join(' ')}
                  >
                    {t(`reputation.tips.${key}`)}
                  </Text>
                </View>
              ))}
            </View>
          </Group>
        </Appear>

        {/* Nhật ký */}
        <Appear index={3}>
          <SectionTitle
            title={t('reputation.logsTitle')}
            subtitle={t('reputation.logsSubtitle')}
          />
          {events.length === 0 ? (
            <Group>
              <EmptyState
                icon={
                  <ShieldIcon
                    size={26}
                    color={isGlass ? '#ffffff' : palette.primary}
                    strokeWidth={1.9}
                  />
                }
                title={t('common.emptyState')}
                description={t('reputation.subtitle')}
              />
            </Group>
          ) : (
            <Group>
              {events.map((event, index) => {
                const positive = event.diemAnhHuong > 0;
                const existing = complaintByEventId.get(event.id);
                const complainable =
                  COMPLAINABLE_EVENT_TYPES.includes(event.loaiSuKien) && !existing;
                const occurredAt = new Date(event.thoiGian);

                return (
                  <React.Fragment key={event.id}>
                    <PressableScale
                      disabled={!complainable}
                      onPress={() => openComplaint(event)}
                      scaleTo={0.985}
                      className="flex-row items-center gap-3 px-4 py-[13px]"
                    >
                      <View
                        style={{
                          backgroundColor: `${positive ? IOS_COLORS.green : IOS_COLORS.red}1f`,
                        }}
                        className="h-[34px] w-[34px] items-center justify-center rounded-[11px]"
                      >
                        {positive ? (
                          <LeafIcon size={17} color={IOS_COLORS.green} strokeWidth={2} />
                        ) : (
                          <WarnIcon size={17} color={IOS_COLORS.red} strokeWidth={2.1} />
                        )}
                      </View>

                      <View className="min-w-0 flex-1">
                        <Text
                          numberOfLines={1}
                          className={[
                            'text-[14.5px] font-semibold tracking-tight',
                            primaryText,
                          ].join(' ')}
                        >
                          {event.ghiChu || eventTitle(event)}
                        </Text>
                        <Text className={['mt-[2px] text-[12px]', secondaryText].join(' ')}>
                          {formatShortDate(occurredAt, language)} ·{' '}
                          {formatTime(occurredAt, language)} · {event.diemTruocKhi} →{' '}
                          {event.diemSauKhi}
                        </Text>
                        {existing && (
                          <View className="mt-[6px] flex-row">
                            <Badge
                              label={t(`reputation.complaints.status.${existing.trangThai}`)}
                              tone={STATUS_TONE[existing.trangThai]}
                            />
                          </View>
                        )}
                      </View>

                      <Text
                        className={[
                          'text-[16px] font-bold tracking-tight',
                          positive ? 'text-ios-green' : 'text-ios-red',
                        ].join(' ')}
                      >
                        {positive ? '+' : ''}
                        {event.diemAnhHuong}
                      </Text>
                      {complainable && (
                        <ChevronRightIcon size={15} color={mutedIcon} />
                      )}
                    </PressableScale>
                    {index < events.length - 1 && <Separator inset={61} />}
                  </React.Fragment>
                );
              })}
            </Group>
          )}
          {hasMore && (
            <View className="mt-2 items-center">
              <TextButton
                title={t('reputation.loadMore')}
                onPress={() => void loadMore()}
                disabled={isLoadingMore}
              />
            </View>
          )}
        </Appear>

        {/* Khiếu nại của tôi */}
        <Appear index={4}>
          <SectionTitle
            title={t('reputation.complaints.title')}
            subtitle={t('reputation.complaints.subtitle')}
          />
          <View
            className={[
              'mb-3 flex-row items-center gap-3 rounded-[18px] p-4',
              isGlass
                ? 'border-[0.5px] border-white/20 bg-white/[0.10]'
                : 'border border-black/[0.05] bg-ios-card',
            ].join(' ')}
          >
            <View
              className={[
                'h-[38px] w-[38px] items-center justify-center rounded-[12px]',
                isGlass ? 'bg-white/15' : 'bg-ios-orange/[0.12]',
              ].join(' ')}
            >
              <DocIcon size={18} color={IOS_COLORS.orange} strokeWidth={2.1} />
            </View>
            <Text
              className={[
                'min-w-0 flex-1 text-[13px] leading-[18px]',
                isGlass ? 'text-white/80' : 'text-ios-label',
              ].join(' ')}
            >
              {t('reputation.complaintBanner')}
            </Text>
          </View>

          {complaints.length > 0 && (
            <Group>
              {complaints.map((item, index) => (
                <React.Fragment key={item.id}>
                  <View className="gap-[6px] px-4 py-[13px]">
                    <View className="flex-row items-center gap-2">
                      <Text
                        numberOfLines={1}
                        className={[
                          'min-w-0 flex-1 text-[14px] font-semibold tracking-tight',
                          primaryText,
                        ].join(' ')}
                      >
                        {item.suKienGoc
                          ? eventTitle(item.suKienGoc)
                          : t('reputation.complaint.title')}
                      </Text>
                      <Badge
                        label={t(`reputation.complaints.status.${item.trangThai}`)}
                        tone={STATUS_TONE[item.trangThai]}
                      />
                    </View>
                    <Text
                      numberOfLines={2}
                      className={['text-[13px] leading-[18px]', secondaryText].join(' ')}
                    >
                      {item.lyDoKhieuNai}
                    </Text>
                    {item.ketQua && (
                      <Text
                        className={[
                          'text-[12.5px] leading-[17px]',
                          isGlass ? 'text-white/75' : 'text-ios-label',
                        ].join(' ')}
                      >
                        {t('reputation.complaints.result', { text: item.ketQua })}
                      </Text>
                    )}
                    <Text className={['text-[11.5px]', secondaryText].join(' ')}>
                      {formatShortDate(new Date(item.thoiGianGui), language)} ·{' '}
                      {formatTime(new Date(item.thoiGianGui), language)}
                    </Text>
                  </View>
                  {index < complaints.length - 1 && <Separator inset={16} />}
                </React.Fragment>
              ))}
            </Group>
          )}
        </Appear>
      </View>

      <Sheet
        visible={target !== null}
        onClose={() => setTarget(null)}
        title={t('reputation.complaint.title')}
        description={t('reputation.complaint.desc')}
        footer={
          <Button
            title={t('reputation.complaint.submit')}
            onPress={() => void handleSendComplaint()}
            isLoading={isSubmitting}
          />
        }
      >
        {target && (
          <View
            className={[
              'mb-3 gap-2 rounded-[14px] p-3',
              isGlass ? 'bg-white/[0.08]' : 'bg-ios-bg',
            ].join(' ')}
          >
            <View className="flex-row items-center gap-2">
              <Text
                numberOfLines={1}
                className={['min-w-0 flex-1 text-[14px] font-semibold', primaryText].join(' ')}
              >
                {eventTitle(target)}
              </Text>
              <Text className="text-[14px] font-bold text-ios-red">{target.diemAnhHuong}</Text>
            </View>
            <Text className={['text-[12px]', secondaryText].join(' ')}>
              {formatShortDate(new Date(target.thoiGian), language)} ·{' '}
              {formatTime(new Date(target.thoiGian), language)}
            </Text>
            {target.anhMinhChung && (
              <View className="gap-1">
                <Text className={['text-[11.5px] font-semibold', secondaryText].join(' ')}>
                  {t('reputation.complaint.evidence')}
                </Text>
                <Image
                  source={{ uri: target.anhMinhChung }}
                  className="h-[150px] w-full rounded-[10px]"
                  resizeMode="cover"
                />
              </View>
            )}
          </View>
        )}
        <TextField
          label={t('reputation.complaint.inputLabel')}
          value={complaint}
          onChangeText={(value) => {
            setComplaint(value);
            setComplaintError('');
          }}
          placeholder={t('reputation.complaint.inputPlaceholder')}
          multiline
          numberOfLines={4}
          style={{ minHeight: 88, textAlignVertical: 'top' }}
          error={complaintError}
        />
        <Text
          className={[
            'mt-2 px-1 text-[12px] leading-[16px]',
            isGlass ? 'text-white/40' : 'text-ios-tertiary',
          ].join(' ')}
        >
          {t('reputation.complaint.onlyOnce')}
        </Text>
      </Sheet>
    </CollapsibleScreen>
  );
}
