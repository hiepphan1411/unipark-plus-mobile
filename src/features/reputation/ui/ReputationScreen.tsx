import React, { useMemo, useState } from 'react';
import { Image, RefreshControl, View } from 'react-native';
import {
  formatCurrency,
  formatLongDate,
  formatShortDate,
  formatTime,
  useTranslation,
} from '../../../core/config/i18n';
import { useTheme } from '../../../core/config/theme';
import type { MainTabScreenProps } from '../../../core/navigation/navigation.types';
import {
  COMPLAINABLE_EVENT_TYPES,
  type ComplaintStatus,
  type ReputationBenefits,
  type ReputationComplaint,
  type ReputationEntry,
} from '../../../shared/services/reputation.service';
import { useAuthStore } from '../../../shared/store/auth.store';
import { getApiErrorMessage } from '../../../shared/utils/api-error.util';
import {
  Appear,
  Badge,
  Button,
  ChevronRightIcon,
  CollapsibleScreen,
  EmptyState,
  FeatureCard,
  Group,
  GroupTitle,
  ImageViewer,
  ListRow,
  Metric,
  PressableScale,
  ProgressRing,
  SectionTitle,
  Separator,
  Sheet,
  showAlert,
  Skeleton,
  SkeletonText,
  Text,
  TextButton,
  TextField,
  useFeatureCardTheme,
  VerticalDivider,
} from '../../../shared/ui';
import type { BadgeTone } from '../../../shared/ui';
import type { RankInfo } from '../libs/reputation.demo';
import { MAX_REPUTATION_SCORE, reputationEventTitleKey, resolveRank } from '../libs/reputation.demo';
import { useReputation } from '../libs/use-reputation';

const STATUS_TONE: Record<ComplaintStatus, BadgeTone> = {
  PENDING: 'warning',
  ESCALATED: 'info',
  ACCEPTED: 'success',
  REJECTED: 'danger',
};

type SheetMode = 'detail' | 'complaint';

/** "+1" / "−7" - dùng dấu trừ thật cho thẳng hàng với dấu cộng. */
function signedPoints(points: number): string {
  return points > 0 ? `+${points}` : `−${Math.abs(points)}`;
}

export function ReputationScreen({ navigation }: MainTabScreenProps<'Reputation'>) {
  const { t, language } = useTranslation();
  const { palette } = useTheme();
  const user = useAuthStore((s) => s.user);
  const {
    summary,
    events,
    complaints,
    complaintByEventId,
    hasMore,
    isLoading,
    isLoadingMore,
    reload,
    loadMore,
    submitComplaint,
  } = useReputation();

  const [isRefreshing, setIsRefreshing] = useState(false);
  const [selected, setSelected] = useState<ReputationEntry | null>(null);
  const [mode, setMode] = useState<SheetMode>('detail');
  const [complaint, setComplaint] = useState('');
  const [complaintError, setComplaintError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [viewerUri, setViewerUri] = useState<string | null>(null);

  const refresh = async () => {
    setIsRefreshing(true);
    try {
      await reload();
    } finally {
      setIsRefreshing(false);
    }
  };

  const openDetail = (event: ReputationEntry) => {
    setSelected(event);
    setMode('detail');
    setComplaint('');
    setComplaintError('');
  };

  const closeSheet = () => setSelected(null);

  const handleSendComplaint = async () => {
    if (!selected) return;
    if (!complaint.trim()) {
      setComplaintError(t('reputation.complaint.errorEmpty'));
      return;
    }
    setIsSubmitting(true);
    try {
      await submitComplaint(selected.id, complaint.trim());
      setSelected(null);
      showAlert(t('common.success'), t('reputation.complaint.success'), undefined, { tone: 'success' });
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
  const windowDays = summary?.soNgayThongKe ?? 30;
  const violations = summary?.viPham;

  const at = (iso: string) =>
    t('reputation.at', {
      date: formatShortDate(new Date(iso), language),
      time: formatTime(new Date(iso), language),
    });

  const selectedComplaint = selected ? complaintByEventId.get(selected.id) : undefined;
  const canComplain =
    !!selected && COMPLAINABLE_EVENT_TYPES.includes(selected.loaiSuKien) && !selectedComplaint;

  return (
    <CollapsibleScreen
      title={t('reputation.title')}
      eyebrow={t('reputation.subtitle')}
      refreshControl={
        <RefreshControl refreshing={isRefreshing} onRefresh={refresh} tintColor={palette.primary} />
      }
    >
      <View className="px-4">
        {/* Vòng điểm - thẻ tổng quan để con số quan trọng nhất của màn nổi lên */}
        <Appear index={0}>
          <FeatureCard variant="waves">
            <ScoreCardContent
              score={score}
              rank={rank}
              maxScore={summary?.diemToiDa ?? MAX_REPUTATION_SCORE}
              benefits={summary?.quyenLoi}
            />
          </FeatureCard>
        </Appear>

        {/* Vi phạm theo mức trong cửa sổ thống kê - lấy từ /reputation/me */}
        <Appear index={1}>
          <SectionTitle
            title={t('reputation.stats.title')}
            subtitle={t('reputation.stats.window', { days: windowDays })}
          />
          <Group>
            <View className="flex-row py-4">
              <Metric
                value={violations?.mucNhe ?? 0}
                label={t('reputation.stats.minor')}
                tone={(violations?.mucNhe ?? 0) > 0 ? 'warning' : 'default'}
                isLoading={isLoading}
              />
              <VerticalDivider className="my-1" />
              <Metric
                value={violations?.mucTrungBinh ?? 0}
                label={t('reputation.stats.moderate')}
                tone={(violations?.mucTrungBinh ?? 0) > 0 ? 'danger' : 'default'}
                isLoading={isLoading}
              />
              <VerticalDivider className="my-1" />
              <Metric
                value={violations?.mucNghiemTrong ?? 0}
                label={t('reputation.stats.severe')}
                tone={(violations?.mucNghiemTrong ?? 0) > 0 ? 'danger' : 'default'}
                isLoading={isLoading}
              />
            </View>
          </Group>
          {/* Cảnh báo đậu sai vị trí từ camera giám sát - còn trong ân hạn thì chưa bị trừ điểm */}
          <Group className="mt-3">
            <ListRow
              title={t('parkingAlerts.entry')}
              subtitle={t('parkingAlerts.entrySubtitle')}
              onPress={() => navigation.navigate('ParkingAlerts')}
              showChevron
              last
            />
          </Group>
        </Appear>

        {/* Nhật ký */}
        <Appear index={2}>
          <SectionTitle title={t('reputation.logsTitle')} subtitle={t('reputation.logsSubtitle')} />
          <Group>
            {isLoading ? (
              <EventListSkeleton />
            ) : events.length === 0 ? (
              <EmptyState title={t('reputation.emptyLogs')} />
            ) : (
              events.map((event, index) => (
                <React.Fragment key={event.id}>
                  <EventRow
                    event={event}
                    title={eventTitle(event)}
                    time={at(event.thoiGian)}
                    complaint={complaintByEventId.get(event.id)}
                    onPress={() => openDetail(event)}
                  />
                  {index < events.length - 1 && <Separator />}
                </React.Fragment>
              ))
            )}
          </Group>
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

        {/* Khiếu nại của tôi - chỉ hiện khi đã có khiếu nại; chạm để xem sự kiện gốc */}
        {complaints.length > 0 && (
          <Appear index={3}>
            <SectionTitle
              title={t('reputation.complaints.title')}
              subtitle={t('reputation.complaints.subtitle')}
            />
            <Group>
              {complaints.map((item, index) => (
                <React.Fragment key={item.id}>
                  <PressableScale
                    disabled={!item.suKienGoc}
                    onPress={() => item.suKienGoc && openDetail(item.suKienGoc)}
                    scaleTo={0.99}
                    dimTo={0.7}
                    className="active:bg-ios-ink/[0.05]"
                  >
                    <View className="gap-[5px] px-4 py-[13px]">
                      <View className="flex-row items-center gap-2">
                        <Text
                          numberOfLines={1}
                          className="min-w-0 flex-1 text-[15.5px] font-semibold tracking-tight text-ios-label"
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
                      <Text numberOfLines={2} className="text-[14px] leading-[19px] text-ios-secondary">
                        {item.lyDoKhieuNai}
                      </Text>
                      <Text className="text-[12.5px] text-ios-secondary">{at(item.thoiGianGui)}</Text>
                    </View>
                  </PressableScale>
                  {index < complaints.length - 1 && <Separator />}
                </React.Fragment>
              ))}
            </Group>
          </Appear>
        )}

        {/* Mẹo giữ điểm */}
        <Appear index={4}>
          <GroupTitle>{t('reputation.tipsTitle')}</GroupTitle>
          <Group>
            {(['one', 'two', 'three'] as const).map((key, index) => (
              <React.Fragment key={key}>
                <Text className="px-4 py-[12px] text-[15px] leading-[20px] text-ios-label">
                  {t(`reputation.tips.${key}`)}
                </Text>
                {index < 2 && <Separator />}
              </React.Fragment>
            ))}
          </Group>
        </Appear>
      </View>

      {/* Một bảng trượt cho cả xem chi tiết lẫn gửi khiếu nại - không mở bảng chồng bảng */}
      <Sheet
        visible={selected !== null}
        onClose={closeSheet}
        title={mode === 'complaint' ? t('reputation.complaint.title') : t('reputation.detail.title')}
        description={mode === 'complaint' ? t('reputation.complaint.desc') : undefined}
        footer={
          mode === 'complaint' ? (
            <View className="gap-[6px]">
              <Button
                title={t('reputation.complaint.submit')}
                onPress={() => void handleSendComplaint()}
                isLoading={isSubmitting}
              />
              <TextButton
                title={t('reputation.detail.back')}
                tone="muted"
                className="items-center"
                onPress={() => setMode('detail')}
              />
            </View>
          ) : canComplain ? (
            <Button
              title={t('reputation.detail.complain')}
              variant="secondary"
              onPress={() => setMode('complaint')}
            />
          ) : undefined
        }
      >
        {selected &&
          (mode === 'complaint' ? (
            <>
              <View className="mb-3">
                <Group>
                  <ListRow
                    title={eventTitle(selected)}
                    subtitle={at(selected.thoiGian)}
                    rightSlot={<PointsPill points={selected.diemAnhHuong} />}
                    showChevron={false}
                    last
                  />
                </Group>
              </View>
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
              <Text className="mt-2 px-4 text-[12.5px] leading-[17px] text-ios-secondary">
                {t('reputation.complaint.onlyOnce')}
              </Text>
            </>
          ) : (
            <EventDetail
              event={selected}
              title={eventTitle(selected)}
              complaint={selectedComplaint}
              onViewImage={setViewerUri}
            />
          ))}
      </Sheet>

      <ImageViewer
        visible={viewerUri !== null}
        uri={viewerUri}
        title={t('reputation.complaint.evidence')}
        onClose={() => setViewerUri(null)}
      />
    </CollapsibleScreen>
  );
}

/** Nội dung thẻ điểm - tách riêng để đọc bộ màu của kiểu thẻ tổng quan đang chọn. */
function ScoreCardContent({
  score,
  rank,
  maxScore,
  benefits,
}: {
  score: number;
  rank: RankInfo;
  maxScore: number;
  benefits?: ReputationBenefits;
}) {
  const { t, language } = useTranslation();
  const card = useFeatureCardTheme();
  if (!card) {
    return null;
  }
  const lines = benefits
    ? benefits.canBaoVeXacNhan
      ? [t('reputation.benefits.restricted')]
      : [
          benefits.giamPhiLuot > 0 && t('reputation.benefits.fee', { percent: benefits.giamPhiLuot }),
          benefits.giamGiaGoi > 0 && t('reputation.benefits.package', { percent: benefits.giamGiaGoi }),
          benefits.hanMucNo > 0
            ? t('reputation.benefits.debt', { amount: formatCurrency(benefits.hanMucNo, language) })
            : t('reputation.benefits.noDebt'),
        ].filter((line): line is string => !!line)
    : [t('reputation.benefit')];

  return (
    <>
      <View className="items-center px-5 pb-5 pt-6">
        <ProgressRing
          progress={Math.min(1, score / maxScore)}
          size={148}
          thickness={12}
          color={card.foreground}
          trackColor={card.foregroundTrack}
        >
          <Text
            className={[
              'text-[46px] font-bold leading-[50px] tracking-tighter',
              card.highlight,
            ].join(' ')}
          >
            {score}
          </Text>
          <Text className={['text-[13px]', card.muted].join(' ')}>
            {t('reputation.outOf', { max: maxScore })}
          </Text>
        </ProgressRing>

        <Text className={['mt-4 text-[18px] font-bold tracking-tight', card.text].join(' ')}>
          {t(rank.labelKey)}
        </Text>
        <Text className={['mt-[4px] text-center text-[14px] leading-[19px]', card.muted].join(' ')}>
          {rank.next
            ? t('reputation.toNextRank', {
                points: Math.max(0, rank.next.missing),
                rank: t(rank.next.labelKey),
              })
            : t('reputation.maxRank')}
        </Text>
      </View>
      <View className={['mx-5 h-[0.5px]', card.divider].join(' ')} />
      <View className="gap-[4px] px-5 py-[12px]">
        {lines.map((line) => (
          <Text key={line} className={['text-[13px] leading-[18px]', card.muted].join(' ')}>
            {line}
          </Text>
        ))}
      </View>
    </>
  );
}

/** Nhãn điểm cộng/trừ: nền nhạt cùng màu, số đậm - nhìn lướt là phân biệt được ngay. */
function PointsPill({ points }: { points: number }) {
  const positive = points > 0;
  return (
    <View
      className={[
        'min-w-[46px] items-center rounded-full px-[9px] py-[3px]',
        positive ? 'bg-ios-green/15' : 'bg-ios-red/[0.13]',
      ].join(' ')}
    >
      <Text
        className={[
          'text-[14px] font-bold tracking-tight',
          positive ? 'text-ios-green' : 'text-ios-red',
        ].join(' ')}
      >
        {signedPoints(points)}
      </Text>
    </View>
  );
}

/** Giữ chỗ nhật ký lúc tải lần đầu - cùng khung với EventRow. */
function EventListSkeleton() {
  const rows = [
    { title: '58%', note: '86%' },
    { title: '46%', note: '72%' },
    { title: '52%', note: '80%' },
  ] as const;

  return (
    <>
      {rows.map((row, index) => (
        <React.Fragment key={index}>
          <View className="py-[13px] pl-4 pr-3">
            <View className="flex-row items-center gap-2">
              <View className="min-w-0 flex-1">
                <SkeletonText size={15.5} width={row.title} />
              </View>
              <Skeleton width={46} height={24} radius={12} />
            </View>
            <SkeletonText size={13.5} lineHeight={18} width={row.note} className="mt-[4px]" />
            <SkeletonText size={12.5} width={110} className="mt-[6px]" />
          </View>
          {index < rows.length - 1 && <Separator />}
        </React.Fragment>
      ))}
    </>
  );
}

/**
 * Một dòng nhật ký: loại sự kiện (1 dòng) + điểm, ghi chú tối đa 2 dòng, thời gian và trạng
 * thái khiếu nại. Ghi chú dài đọc trọn trong bảng chi tiết.
 */
function EventRow({
  event,
  title,
  time,
  complaint,
  onPress,
}: {
  event: ReputationEntry;
  title: string;
  time: string;
  complaint?: ReputationComplaint;
  onPress: () => void;
}) {
  const { t } = useTranslation();
  const { ios } = useTheme();
  const complainable = COMPLAINABLE_EVENT_TYPES.includes(event.loaiSuKien) && !complaint;
  const note = event.ghiChu?.trim();

  return (
    <PressableScale
      onPress={onPress}
      scaleTo={0.99}
      dimTo={0.7}
      accessibilityRole="button"
      className="active:bg-ios-ink/[0.05]"
    >
      <View className="flex-row items-center gap-3 py-[13px] pl-4 pr-3">
        <View className="min-w-0 flex-1">
          <View className="flex-row items-center gap-2">
            <Text
              numberOfLines={1}
              className="min-w-0 flex-1 text-[15.5px] font-semibold tracking-tight text-ios-label"
            >
              {title}
            </Text>
            <PointsPill points={event.diemAnhHuong} />
          </View>
          {!!note && (
            <Text
              numberOfLines={2}
              className="mt-[4px] text-[13.5px] leading-[18px] text-ios-secondary"
            >
              {note}
            </Text>
          )}
          <View className="mt-[6px] flex-row flex-wrap items-center gap-x-2 gap-y-1">
            <Text className="text-[12.5px] text-ios-secondary">{time}</Text>
            {complaint ? (
              <Badge
                label={t(`reputation.complaints.status.${complaint.trangThai}`)}
                tone={STATUS_TONE[complaint.trangThai]}
              />
            ) : (
              complainable && (
                <Text className="text-[12.5px] font-semibold text-primary">
                  {t('reputation.detail.complainable')}
                </Text>
              )
            )}
          </View>
        </View>
        <ChevronRightIcon color={ios.tertiary} />
      </View>
    </PressableScale>
  );
}

/** Nội dung bảng chi tiết một sự kiện. */
function EventDetail({
  event,
  title,
  complaint,
  onViewImage,
}: {
  event: ReputationEntry;
  title: string;
  complaint?: ReputationComplaint;
  onViewImage: (uri: string) => void;
}) {
  const { t, language } = useTranslation();
  const positive = event.diemAnhHuong > 0;
  const time = new Date(event.thoiGian);
  const note = event.ghiChu?.trim();

  return (
    <View className="gap-4">
      {/* Điểm cộng/trừ là thông tin chính - đặt to ở đầu bảng */}
      <View className="items-center px-2 pt-1">
        <Text
          className={[
            'text-[44px] font-bold leading-[50px] tracking-tighter',
            positive ? 'text-ios-green' : 'text-ios-red',
          ].join(' ')}
        >
          {signedPoints(event.diemAnhHuong)}
        </Text>
        <Text className="text-[13px] text-ios-secondary">{t('reputation.detail.points')}</Text>
        <Text className="mt-3 text-center text-[17px] font-semibold leading-[22px] tracking-tight text-ios-label">
          {title}
        </Text>
      </View>

      <Group>
        <ListRow
          title={t('reputation.detail.scoreChange')}
          value={`${event.diemTruocKhi} → ${event.diemSauKhi}`}
          showChevron={false}
        />
        <ListRow
          title={t('reputation.detail.time')}
          value={`${formatTime(time, language)}, ${formatShortDate(time, language)}`}
          showChevron={false}
          last
        />
      </Group>

      {!!note && (
        <View>
          <Text className="mb-[7px] ml-4 text-[13px] font-medium text-ios-secondary">
            {t('reputation.detail.note')}
          </Text>
          <Group>
            <Text selectable className="px-4 py-[13px] text-[15px] leading-[21px] text-ios-label">
              {note}
            </Text>
          </Group>
        </View>
      )}

      {!!event.anhMinhChung && (
        <View>
          <Text className="mb-[7px] ml-4 text-[13px] font-medium text-ios-secondary">
            {t('reputation.complaint.evidence')}
          </Text>
          <PressableScale
            onPress={() => onViewImage(event.anhMinhChung as string)}
            scaleTo={0.98}
            accessibilityRole="imagebutton"
          >
            <Image
              source={{ uri: event.anhMinhChung }}
              className="h-[180px] w-full rounded-[20px] bg-ios-fill"
              resizeMode="cover"
            />
          </PressableScale>
        </View>
      )}

      {complaint && (
        <View>
          <Text className="mb-[7px] ml-4 text-[13px] font-medium text-ios-secondary">
            {t('reputation.detail.complaint')}
          </Text>
          <Group>
            <View className="gap-[6px] px-4 py-[13px]">
              <View className="self-start">
                <Badge
                  label={t(`reputation.complaints.status.${complaint.trangThai}`)}
                  tone={STATUS_TONE[complaint.trangThai]}
                />
              </View>
              <Text selectable className="text-[15px] leading-[21px] text-ios-label">
                {complaint.lyDoKhieuNai}
              </Text>
              {!!complaint.ketQua && (
                <Text className="text-[14px] leading-[19px] text-ios-secondary">
                  {t('reputation.complaints.result', { text: complaint.ketQua })}
                </Text>
              )}
              <Text className="text-[12.5px] text-ios-secondary">
                {t('reputation.detail.sentAt', {
                  date: formatLongDate(new Date(complaint.thoiGianGui), language),
                })}
              </Text>
            </View>
          </Group>
        </View>
      )}
    </View>
  );
}
