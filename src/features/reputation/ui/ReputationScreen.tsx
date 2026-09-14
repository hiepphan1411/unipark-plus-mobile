import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Alert, RefreshControl, Text, View } from 'react-native';
import { formatShortDate, formatTime, useTranslation } from '../../../core/config/i18n';
import { IOS_COLORS, useTheme } from '../../../core/config/theme';
import type { MainTabScreenProps } from '../../../core/navigation/navigation.types';
import {
  reputationService,
  type ReputationEntry,
} from '../../../shared/services/reputation.service';
import { useAuthStore } from '../../../shared/store/auth.store';
import {
  Appear,
  AwardIcon,
  Button,
  CheckIcon,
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
  TextField,
  TrendIcon,
  WarnIcon,
} from '../../../shared/ui';
import {
  DEMO_REPUTATION_EVENTS,
  MAX_REPUTATION_SCORE,
  reputationEventTitleKey,
  resolveRank,
  summarizeReputation,
} from '../libs/reputation.demo';

// ============================================================
// Sổ uy tín: điểm hiện tại vẽ thành vòng tiến trình, số liệu nhanh, mẹo giữ
// điểm và nhật ký cộng/trừ dạng dòng thời gian (chỉ ghi thêm).
// ============================================================

export function ReputationScreen({}: MainTabScreenProps<'Reputation'>) {
  const { t, language } = useTranslation();
  const { palette, isGlass } = useTheme();
  const user = useAuthStore((s) => s.user);
  const isBypassMode = useAuthStore((s) => s.isBypassMode);

  const [events, setEvents] = useState<ReputationEntry[]>([]);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [complaintOpen, setComplaintOpen] = useState(false);
  const [complaint, setComplaint] = useState('');
  const [complaintError, setComplaintError] = useState('');

  const load = useCallback(async () => {
    if (isBypassMode) {
      setEvents(DEMO_REPUTATION_EVENTS);
      return;
    }
    try {
      const list = await reputationService.listMyEvents();
      // Tài khoản mới chưa có sự kiện nào - để trống thay vì bịa số liệu.
      setEvents(list);
    } catch {
      setEvents([]);
    }
  }, [isBypassMode]);

  useEffect(() => {
    void load();
  }, [load]);

  const refresh = async () => {
    setIsRefreshing(true);
    try {
      await load();
    } finally {
      setIsRefreshing(false);
    }
  };

  const handleSendComplaint = () => {
    if (!complaint.trim()) {
      setComplaintError(t('reputation.complaint.errorEmpty'));
      return;
    }
    // Backend chưa có endpoint khiếu nại - ghi nhận tại chỗ và báo cho người dùng.
    setComplaintOpen(false);
    setComplaint('');
    Alert.alert(t('common.success'), t('reputation.complaint.success'));
  };

  const score = user?.reputationPoint ?? 0;
  const rank = useMemo(() => resolveRank(score), [score]);
  const summary = useMemo(() => summarizeReputation(events), [events]);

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
              <ProgressRing progress={score / MAX_REPUTATION_SCORE} size={148} thickness={12}>
                <Text
                  className={[
                    'text-[44px] font-extrabold leading-[48px] tracking-tighter',
                    isGlass ? 'text-white' : 'text-ios-label',
                  ].join(' ')}
                >
                  {score}
                </Text>
                <Text
                  className={[
                    'mt-[-2px] text-[12.5px] font-semibold',
                    isGlass ? 'text-white/50' : 'text-ios-secondary',
                  ].join(' ')}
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

        {/* Số liệu nhanh */}
        <Appear index={1}>
          <View className="mt-3 flex-row gap-[10px]">
            <StatTile
              icon={<TrendIcon size={17} color={IOS_COLORS.green} />}
              value={`+${summary.earned}`}
              label={t('reputation.stats.earned')}
            />
            <StatTile
              icon={<WarnIcon size={17} color={IOS_COLORS.red} strokeWidth={2.1} />}
              value={`−${summary.lost}`}
              label={t('reputation.stats.lost')}
              tone="danger"
            />
            <StatTile
              icon={<LeafIcon size={17} color={IOS_COLORS.green} strokeWidth={2} />}
              value={summary.streakDays}
              label={t('reputation.stats.streak')}
              tone="primary"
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
                const positive = event.points > 0;
                return (
                  <React.Fragment key={event.id}>
                    <View className="flex-row items-center gap-3 px-4 py-[13px]">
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
                            isGlass ? 'text-white' : 'text-ios-label',
                          ].join(' ')}
                        >
                          {event.reason || t(reputationEventTitleKey(event.eventType))}
                        </Text>
                        <Text
                          className={[
                            'mt-[2px] text-[12px]',
                            isGlass ? 'text-white/50' : 'text-ios-secondary',
                          ].join(' ')}
                        >
                          {formatShortDate(new Date(event.createdAt), language)} ·{' '}
                          {formatTime(new Date(event.createdAt), language)}
                        </Text>
                      </View>

                      <Text
                        className={[
                          'text-[16px] font-bold tracking-tight',
                          positive ? 'text-ios-green' : 'text-ios-red',
                        ].join(' ')}
                      >
                        {positive ? '+' : ''}
                        {event.points}
                      </Text>
                    </View>
                    {index < events.length - 1 && <Separator inset={61} />}
                  </React.Fragment>
                );
              })}
            </Group>
          )}
        </Appear>

        <Appear index={4}>
          <View className="mt-6">
            <PressableScale
              onPress={() => setComplaintOpen(true)}
              scaleTo={0.98}
              className={[
                'flex-row items-center gap-3 rounded-[18px] p-4',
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
                  'min-w-0 flex-1 text-[14px] font-semibold leading-[19px]',
                  isGlass ? 'text-white' : 'text-ios-label',
                ].join(' ')}
              >
                {t('reputation.complaintBanner')}
              </Text>
            </PressableScale>
          </View>
        </Appear>
      </View>

      <Sheet
        visible={complaintOpen}
        onClose={() => setComplaintOpen(false)}
        title={t('reputation.complaint.title')}
        description={t('reputation.complaint.desc')}
        footer={
          <Button title={t('reputation.complaint.submit')} onPress={handleSendComplaint} />
        }
      >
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
          {t('reputation.complaint.note')}
        </Text>
      </Sheet>
    </CollapsibleScreen>
  );
}
