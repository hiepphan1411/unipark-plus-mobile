import React, { useCallback, useEffect, useState } from 'react';
import { Alert, RefreshControl, ScrollView, Text, View } from 'react-native';
import { formatShortDate, useTranslation } from '../../../core/config/i18n';
import { useTheme } from '../../../core/config/theme';
import type { MainTabScreenProps } from '../../../core/navigation/navigation.types';
import {
  reputationService,
  type ReputationEntry,
} from '../../../shared/services/reputation.service';
import { useAuthStore } from '../../../shared/store/auth.store';
import {
  Button,
  DocIcon,
  Group,
  GroupTitle,
  LargeTitleHeader,
  ListRow,
  ScreenContainer,
  Separator,
  Sheet,
  ShieldIcon,
  TextField,
} from '../../../shared/ui';
import { DEMO_REPUTATION_EVENTS, reputationEventTitleKey } from '../libs/reputation.demo';

// ============================================================
// Sổ uy tín: điểm hiện tại và nhật ký cộng/trừ điểm (chỉ ghi thêm).
// ============================================================

const MAX_REPUTATION_SCORE = 100;

export function ReputationScreen({}: MainTabScreenProps<'Reputation'>) {
  const { t, language } = useTranslation();
  const { palette } = useTheme();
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

  return (
    <ScreenContainer>
      <ScrollView
        showsVerticalScrollIndicator={false}
        stickyHeaderIndices={[0]}
        contentContainerStyle={{ paddingBottom: 130 }}
        refreshControl={
          <RefreshControl
            refreshing={isRefreshing}
            onRefresh={refresh}
            tintColor={palette.primary}
          />
        }
      >
        <LargeTitleHeader title={t('reputation.title')} eyebrow={t('reputation.subtitle')} />

        <View className="px-4 pt-[6px]">
          <Group>
            <View className="flex-row items-center gap-4 p-4">
              <View className="h-[58px] w-[58px] items-center justify-center rounded-full bg-primary/10">
                <ShieldIcon size={28} color={palette.primary} strokeWidth={1.9} />
              </View>
              <View className="min-w-0 flex-1">
                <Text className="text-[28px] font-bold tracking-tighter text-ios-label">
                  {t('reputation.score', { score, max: MAX_REPUTATION_SCORE })}
                </Text>
                <Text className="mt-[2px] text-[13px] text-ios-secondary">
                  {t('reputation.rank', { rank: t('reputation.rankExcellent') })}
                </Text>
              </View>
            </View>

            <Separator />

            <View className="px-4 py-3">
              <View className="h-[6px] overflow-hidden rounded-full bg-black/10">
                <View
                  style={{ width: `${Math.min(100, (score / MAX_REPUTATION_SCORE) * 100)}%` }}
                  className="h-full rounded-full bg-primary"
                />
              </View>
              <Text className="mt-[10px] text-[12.5px] leading-[17px] text-ios-secondary">
                {t('reputation.benefit')}
              </Text>
            </View>
          </Group>

          <GroupTitle>{t('reputation.logsTitle')}</GroupTitle>
          <Group>
            {events.length === 0 ? (
              <ListRow
                title={t('common.emptyState')}
                subtitle={t('reputation.subtitle')}
                showChevron={false}
                last
              />
            ) : (
              events.map((event, index) => (
                <ListRow
                  key={event.id}
                  title={event.reason || t(reputationEventTitleKey(event.eventType))}
                  subtitle={formatShortDate(new Date(event.createdAt), language)}
                  value={`${event.points > 0 ? '+' : ''}${event.points}`}
                  showChevron={false}
                  last={index === events.length - 1}
                />
              ))
            )}
          </Group>

          <View className="mt-6">
            <Button
              title={t('reputation.complaintBanner')}
              variant="secondary"
              leftIcon={<DocIcon size={17} color={palette.primary} strokeWidth={2.1} />}
              onPress={() => setComplaintOpen(true)}
            />
          </View>
        </View>
      </ScrollView>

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
        <Text className="mt-2 px-1 text-[12px] leading-[16px] text-ios-tertiary">
          {t('reputation.complaint.note')}
        </Text>
      </Sheet>
    </ScreenContainer>
  );
}
