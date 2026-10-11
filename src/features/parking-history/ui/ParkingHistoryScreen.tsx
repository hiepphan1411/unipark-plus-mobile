import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, AppState, type AppStateStatus, RefreshControl, View } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import {
  formatCurrency,
  formatDayMonth,
  formatLongDate,
  formatMonthLabel,
  formatShortDate,
  formatTime,
  formatWeekday,
  type Language,
  useTranslation,
} from '../../../core/config/i18n';
import { useTheme } from '../../../core/config/theme';
import type { MainTabScreenProps } from '../../../core/navigation/navigation.types';
import type {
  ParkingHistoryItem,
  ParkingSessionResponse,
  PaymentTransaction,
  TopupResult,
} from '../../../shared/models/user.model';
import {
  parkingSessionService,
  paymentService,
} from '../../../shared/services/parking.service';
import { useAuthStore } from '../../../shared/store/auth.store';
import { useRealtimeStore } from '../../../shared/store/realtime.store';
import { getApiErrorMessage } from '../../../shared/utils/api-error.util';
import { formatDuration } from '../../../shared/utils/format.util';
import { usePaymentSocket } from '../../../shared/hooks/use-payment-socket';
import {
  Appear,
  Button,
  ChevronRightIcon,
  CollapsibleScreen,
  EmptyState,
  FeatureCard,
  Group,
  GroupTitle,
  ListRow,
  Metric,
  PlateTag,
  PressableScale,
  Segmented,
  Separator,
  Sheet,
  showAlert,
  SkeletonText,
  StatusPill,
  Text,
  TextButton,
  useFeatureCardTheme,
  VerticalDivider,
} from '../../../shared/ui';
import { DEMO_HISTORY, sessionMinutes, summarizeHistory } from '../libs/history.demo';
import { PaymentQrPanel } from '../../wallet/ui/components/PaymentQrPanel';

// ============================================================
// Lịch sử gửi xe.
//
// Bố cục: lời nhắc nợ phí (nếu có) → tổng quan tháng → bộ lọc → danh sách gom theo tháng.
// Mỗi lượt chỉ là một dòng gọn (biển số, giờ vào–ra, phí); chạm vào mới mở bảng chi tiết
// có cổng, khu, ô đỗ và các nút thanh toán nợ. Danh sách nạp từng trang PAGE_SIZE lượt.
// ============================================================

const PAGE_SIZE = 6;

type Filter = 'all' | 'active' | 'completed';

type DebtQr = TopupResult & { transactionId: number };

function transactionById(items: PaymentTransaction[]): Map<number, PaymentTransaction> {
  return new Map(items.map((item) => [item.id, item]));
}

function toHistoryItem(
  session: ParkingSessionResponse,
  transactions: Map<number, PaymentTransaction>,
  allTransactions: PaymentTransaction[]
): ParkingHistoryItem {
  let transaction = session.paymentTransactionId
    ? transactions.get(session.paymentTransactionId)
    : undefined;

  let txId = session.paymentTransactionId ?? null;
  if (!txId && session.checkoutPaymentMethod === 'WALLET_DEBT') {
    const pendingMatch = allTransactions.find(
      (t) => t.type === 'PARKING_FEE' && t.status === 'PENDING'
    );
    if (pendingMatch) {
      transaction = pendingMatch;
      txId = pendingMatch.id;
    } else {
      const settledMatch = allTransactions.find(
        (t) =>
          t.type === 'PARKING_FEE' &&
          t.status === 'SUCCESS' &&
          (session.feeCharged == null || Number(t.amount) === Number(session.feeCharged))
      );
      if (settledMatch) {
        transaction = settledMatch;
        txId = settledMatch.id;
      }
    }
  }

  const fee =
    session.feeCharged != null
      ? Number(session.feeCharged)
      : session.feeToBePaid;

  return {
    id: String(session.id),
    plate: session.exitPlate ?? session.entryPlate,
    checkInAt: session.entryTime,
    checkOutAt: session.exitTime,
    fee,
    isMonthlyPass: session.checkoutPaymentMethod === 'ACTIVE_PACKAGE',
    paymentMethod: session.checkoutPaymentMethod ?? null,
    paymentTransactionId: txId,
    paymentStatus:
      transaction?.status ??
      (session.checkoutPaymentMethod === 'ACTIVE_PACKAGE' ||
      session.checkoutPaymentMethod === 'WALLET_DEDUCTED'
        ? 'SUCCESS'
        : session.checkoutPaymentMethod
          ? 'PENDING'
          : null),
    gateIn: 'GATE_IN_01',
    gateOut: session.exitTime ? 'GATE_OUT_01' : undefined,
  };
}

function isDebtItem(item: ParkingHistoryItem): boolean {
  return item.paymentMethod === 'WALLET_DEBT' && item.paymentStatus !== 'SUCCESS';
}

/** Khoá i18n mô tả cách lượt gửi đã được thanh toán (null = chưa ra cổng). */
function paymentLabelKey(item: ParkingHistoryItem): string | null {
  switch (item.paymentMethod) {
    case 'ACTIVE_PACKAGE':
      return 'history.payment.package';
    case 'WALLET_DEDUCTED':
      return 'history.payment.wallet';
    case 'WALLET_DEBT':
      return item.paymentStatus === 'SUCCESS' ? 'history.payment.debtPaid' : 'history.payment.debt';
    case 'SEPAY_PENDING':
      return 'history.payment.sepay';
    default:
      return null;
  }
}

/** Số ngày lịch giữa hôm nay và `date` (0 = hôm nay). */
function daysAgo(date: Date): number {
  const start = new Date(date);
  start.setHours(0, 0, 0, 0);
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  return Math.round((today.getTime() - start.getTime()) / 86_400_000);
}

/**
 * Nhãn ngày ngắn trong một dòng, kiểu Ví của iOS: "Hôm nay", "Hôm qua", thứ trong tuần
 * nếu còn trong 7 ngày, xa hơn thì "07/10".
 */
function relativeDay(date: Date, language: Language, t: (key: string) => string): string {
  const diff = daysAgo(date);
  if (diff === 0) {
    return t('common.today');
  }
  if (diff === 1) {
    return t('common.yesterday');
  }
  return diff < 7 ? formatWeekday(date, language) : formatDayMonth(date, language);
}

export function ParkingHistoryScreen({
  navigation,
}: MainTabScreenProps<'ParkingHistory'>) {
  const { t, language } = useTranslation();
  const { palette } = useTheme();
  const isBypassMode = useAuthStore((s) => s.isBypassMode);

  // Mở màn là xem ngay xe đang gửi - việc người dùng cần nhất khi vào đây.
  const [filter, setFilter] = useState<Filter>('active');
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);
  const [items, setItems] = useState<ParkingHistoryItem[]>(
    isBypassMode ? DEMO_HISTORY : []
  );
  const [isInitialLoading, setIsInitialLoading] = useState(!isBypassMode);
  const [isRefreshing, setIsRefreshing] = useState(false);
  // Một bảng trượt dùng chung: xem chi tiết, rồi chuyển hẳn sang mã QR khi chọn chuyển khoản
  // (iOS không cho mở Modal thứ hai trong lúc Modal đầu đang đóng).
  const [selected, setSelected] = useState<ParkingHistoryItem | null>(null);
  const [activeDebtQr, setActiveDebtQr] = useState<DebtQr | null>(null);
  const [isLoadingQr, setIsLoadingQr] = useState(false);
  const [isPayingDebt, setIsPayingDebt] = useState(false);
  const [isCheckingPayment, setIsCheckingPayment] = useState(false);

  const closeSheet = useCallback(() => {
    setSelected(null);
    setActiveDebtQr(null);
  }, []);

  const handleOpenDebtQr = useCallback(
    async (transactionId: number) => {
      setIsLoadingQr(true);
      try {
        setActiveDebtQr(await paymentService.getParkingFeeDebtQr(transactionId));
      } catch (err) {
        showAlert(t('common.error'), getApiErrorMessage(err, language), undefined, { tone: 'danger' });
      } finally {
        setIsLoadingQr(false);
      }
    },
    [language, t]
  );

  const load = useCallback(async () => {
    if (isBypassMode) {
      setItems(DEMO_HISTORY);
      setIsInitialLoading(false);
      return;
    }
    try {
      const [sessions, transactions] = await Promise.all([
        parkingSessionService.listMyHistory().catch(() => []),
        paymentService.listTransactions().catch(() => []),
      ]);
      const byId = transactionById(transactions);
      setItems(sessions.map((session) => toHistoryItem(session, byId, transactions)));
    } finally {
      // Chỉ tắt màn tải lần đầu ở đây - các lần load() ngầm sau đó (focus/AppState/refresh) không
      // đụng tới cờ này nữa vì đã là false từ lâu, tránh nhấp nháy toàn màn mỗi lần tải lại.
      setIsInitialLoading(false);
    }
  }, [isBypassMode]);

  // Tải lần đầu + mỗi khi BE báo xe vào/ra (WebSocket/push qua use-realtime-sync)
  const sessionVersion = useRealtimeStore((s) => s.sessionVersion);
  useEffect(() => {
    void load();
  }, [load, sessionVersion]);

  const refresh = useCallback(async () => {
    setIsRefreshing(true);
    try {
      await load();
    } finally {
      setIsRefreshing(false);
    }
  }, [load]);

  useFocusEffect(
    useCallback(() => {
      void load();
    }, [load])
  );

  // Khi người dùng chuyển sang app ngân hàng để chuyển khoản rồi quay lại UniPark+,
  // tự động tải lại dữ liệu lịch sử để cập nhật trạng thái mới nhất
  useEffect(() => {
    const subscription = AppState.addEventListener(
      'change',
      (nextAppState: AppStateStatus) => {
        if (nextAppState === 'active') {
          void load();
        }
      }
    );
    return () => subscription.remove();
  }, [load]);

  const handlePayDebt = useCallback(
    async (item: ParkingHistoryItem) => {
      if (!item.paymentTransactionId) {
        return;
      }
      setIsPayingDebt(true);
      try {
        await paymentService.payParkingFeeDebt(item.paymentTransactionId);
        closeSheet();
        await refresh();
        showAlert(
          t('history.debt.successTitle'),
          t('history.debt.successDesc', { amount: formatCurrency(item.fee ?? 0, language) }),
          undefined,
          { tone: 'success' }
        );
      } catch (err) {
        showAlert(t('common.error'), getApiErrorMessage(err, language), undefined, { tone: 'danger' });
      } finally {
        setIsPayingDebt(false);
      }
    },
    [closeSheet, language, refresh, t]
  );

  // Xác nhận thanh toán qua WebSocket /ws/wallet - cùng 1 cơ chế dùng chung với WalletScreen
  // (usePaymentSocket), thay cho polling cũ. Chỉ kết nối trong lúc mã QR nợ phí đang mở.
  const { latestEvent: paymentUpdate } = usePaymentSocket(!!activeDebtQr);
  const isMountedRef = React.useRef(true);
  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
    };
  }, []);

  // Server chỉ emit wallet:update SAU KHI đã lưu transaction SUCCESS, nhưng đã quan sát thực tế
  // 1 lần fetch ngay sau đó đôi khi vẫn đọc được trạng thái cũ trong vài trăm ms (khung nhất quán
  // dữ liệu ngắn) - thử lại có giới hạn thay vì tin tuyệt đối vào đúng 1 lần fetch, đảm bảo danh
  // sách đã đúng trước khi hiện Alert thành công.
  const confirmDebtPaidWithRetry = useCallback(
    async (referenceCode: string) => {
      const MAX_ATTEMPTS = 4;
      const RETRY_DELAY_MS = 700;

      for (let attempt = 0; attempt < MAX_ATTEMPTS; attempt++) {
        if (!isMountedRef.current) return;
        if (attempt > 0) {
          await new Promise((resolve) => setTimeout(resolve, RETRY_DELAY_MS));
          if (!isMountedRef.current) return;
        }
        const txs = await paymentService.listTransactions().catch(() => []);
        const target = txs.find((tx) => tx.referenceCode === referenceCode);
        if (target && target.status === 'SUCCESS') {
          break;
        }
      }

      if (isMountedRef.current) {
        await load();
      }
    },
    [load]
  );

  useEffect(() => {
    if (
      !paymentUpdate ||
      !activeDebtQr ||
      paymentUpdate.transaction.referenceCode !== activeDebtQr.referenceCode
    ) {
      return;
    }

    const { amount, referenceCode } = activeDebtQr;
    closeSheet();
    void confirmDebtPaidWithRetry(referenceCode).then(() => {
      if (!isMountedRef.current) return;
      showAlert(
        t('history.debt.successTitle'),
        t('history.debt.successDesc', { amount: formatCurrency(amount, language) }),
        undefined,
        { tone: 'success' }
      );
    });
  }, [paymentUpdate, activeDebtQr, language, t, closeSheet, confirmDebtPaidWithRetry]);

  const handleManualCheckPayment = useCallback(async () => {
    if (!activeDebtQr) return;
    setIsCheckingPayment(true);
    try {
      const txs = await paymentService.listTransactions();
      const target = txs.find(
        (tx) =>
          tx.id === activeDebtQr.transactionId ||
          (activeDebtQr.referenceCode && tx.referenceCode === activeDebtQr.referenceCode)
      );

      if (target && target.status === 'SUCCESS') {
        closeSheet();
        await refresh();
        showAlert(
          t('history.debt.successTitle'),
          t('history.debt.successDesc', { amount: formatCurrency(activeDebtQr.amount, language) }),
          undefined,
          { tone: 'success' }
        );
      } else {
        showAlert(t('history.debt.pendingTitle'), t('history.debt.pendingDesc'));
      }
    } catch (err) {
      showAlert(t('common.error'), getApiErrorMessage(err, language), undefined, { tone: 'danger' });
    } finally {
      setIsCheckingPayment(false);
    }
  }, [activeDebtQr, closeSheet, language, refresh, t]);

  const summary = useMemo(() => summarizeHistory(items), [items]);
  const debts = useMemo(() => items.filter(isDebtItem), [items]);
  const debtTotal = debts.reduce((sum, item) => sum + (item.fee ?? 0), 0);

  const filtered = useMemo(() => {
    if (filter === 'active') {
      return items.filter((item) => !item.checkOutAt);
    }
    if (filter === 'completed') {
      return items.filter((item) => !!item.checkOutAt);
    }
    return items;
  }, [filter, items]);

  const visibleItems = filtered.slice(0, visibleCount);
  const remaining = filtered.length - visibleItems.length;

  // Gom theo tháng: mỗi ngày thường chỉ một lượt nên gom theo ngày sẽ ra cả dãy thẻ một dòng.
  const groups = useMemo(() => {
    const buckets = new Map<string, ParkingHistoryItem[]>();
    visibleItems.forEach((item) => {
      const label = formatMonthLabel(new Date(item.checkInAt), language);
      buckets.set(label, [...(buckets.get(label) ?? []), item]);
    });
    return Array.from(buckets.entries());
  }, [language, visibleItems]);

  const changeFilter = (next: Filter) => {
    setFilter(next);
    setVisibleCount(PAGE_SIZE);
  };

  return (
    <CollapsibleScreen
      title={t('history.title')}
      eyebrow={t('history.subtitle')}
      refreshControl={
        <RefreshControl refreshing={isRefreshing} onRefresh={refresh} tintColor={palette.primary} />
      }
    >
      <View className="px-4">
          {/* Nợ phí: đặt trên cùng vì chưa trả thì có thể bị chặn ở cổng */}
          {debts.length > 0 && (
            <Appear index={0} className="mb-3">
              <Group>
                <View className="flex-row items-center gap-3 p-4">
                  <View className="min-w-0 flex-1">
                    <Text className="text-[16px] font-semibold tracking-tight text-ios-red">
                      {t('history.debtBanner.title', { count: debts.length })}
                    </Text>
                    <Text className="mt-[3px] text-[13px] leading-[18px] text-ios-secondary">
                      {t('history.debtBanner.desc', {
                        amount: formatCurrency(debtTotal, language),
                      })}
                    </Text>
                  </View>
                  <Button
                    title={t('history.debtBanner.action')}
                    size="sm"
                    fullWidth={false}
                    onPress={() => setSelected(debts[0])}
                  />
                </View>
              </Group>
            </Appear>
          )}

          {/* Tổng quan tháng - thẻ màu nhấn mở đầu màn */}
          <Appear index={1}>
            <FeatureCard variant="waves">
              <MonthSummaryContent summary={summary} isLoading={isInitialLoading} />
            </FeatureCard>
          </Appear>

          {/* Bộ lọc */}
          <Appear index={2} className="mt-6">
            <Segmented
              options={[
                { value: 'active', label: t('history.filter.active') },
                { value: 'completed', label: t('history.filter.completed') },
                { value: 'all', label: t('history.filter.all') },
              ]}
              value={filter}
              onChange={changeFilter}
            />
          </Appear>

          {/* Danh sách - lần tải đầu giữ chỗ vài dòng thay vì báo "chưa có lượt gửi" */}
          {isInitialLoading ? (
            <Appear index={3}>
              <HistoryListSkeleton />
            </Appear>
          ) : filtered.length === 0 ? (
            <Appear index={3}>
              {items.length > 0 && filter === 'active' ? (
                // Không có xe trong bãi nhưng vẫn có lịch sử: gợi ý xem các lượt đã gửi.
                <EmptyState
                  title={t('history.emptyActive')}
                  description={t('history.emptyActiveDesc')}
                  action={
                    <Button
                      title={t('history.viewAll')}
                      size="md"
                      variant="secondary"
                      onPress={() => changeFilter('all')}
                    />
                  }
                />
              ) : (
                <EmptyState
                  title={items.length === 0 ? t('history.empty') : t('history.emptyFiltered')}
                  description={items.length === 0 ? t('history.emptyDesc') : undefined}
                />
              )}
            </Appear>
          ) : (
            groups.map(([label, groupItems], groupIndex) => (
              <Appear key={label} index={3 + groupIndex}>
                <GroupTitle>{label}</GroupTitle>
                <Group>
                  {groupItems.map((item, index) => (
                    <HistoryRow
                      key={item.id}
                      item={item}
                      last={index === groupItems.length - 1}
                      onPress={() => setSelected(item)}
                    />
                  ))}
                </Group>
              </Appear>
            ))
          )}

          {remaining > 0 && (
            <View className="mt-4 items-center">
              <TextButton
                title={t('history.showMore', { count: Math.min(remaining, PAGE_SIZE) })}
                onPress={() => setVisibleCount((count) => count + PAGE_SIZE)}
              />
            </View>
          )}

          {remaining === 0 && filtered.length > PAGE_SIZE && (
            <Text className="mt-5 text-center text-[12.5px] text-ios-secondary">
              {t('history.allLoaded')}
            </Text>
          )}
      </View>

      <Sheet
        visible={!!selected || !!activeDebtQr}
        onClose={closeSheet}
        title={activeDebtQr ? t('history.debt.title') : t('history.detail.title')}
        description={
          activeDebtQr
            ? t('history.debt.desc')
            : selected
              ? formatLongDate(new Date(selected.checkInAt), language)
              : undefined
        }
        footer={
          activeDebtQr ? (
            <View className="gap-[10px]">
              <Button
                title={t('history.debt.check')}
                isLoading={isCheckingPayment}
                onPress={handleManualCheckPayment}
              />
              <Button
                variant="neutral"
                title={t('common.close')}
                onPress={() => {
                  closeSheet();
                  void refresh();
                }}
              />
            </View>
          ) : selected && isDebtItem(selected) ? (
            <View className="gap-[10px]">
              {!!selected.paymentTransactionId && (
                <>
                  <Button
                    title={t('history.debt.payWallet')}
                    isLoading={isPayingDebt}
                    onPress={() => void handlePayDebt(selected)}
                  />
                  <Button
                    title={t('history.debt.payQr')}
                    variant="secondary"
                    isLoading={isLoadingQr}
                    onPress={() => void handleOpenDebtQr(selected.paymentTransactionId!)}
                  />
                </>
              )}
              <TextButton
                title={t('history.debt.topUp')}
                className="items-center"
                onPress={() => {
                  closeSheet();
                  navigation.navigate('Wallet');
                }}
              />
            </View>
          ) : undefined
        }
      >
        {activeDebtQr ? (
          <DebtQrContent qr={activeDebtQr} />
        ) : (
          selected && <HistoryDetail item={selected} />
        )}
      </Sheet>
    </CollapsibleScreen>
  );
}

/** Nội dung thẻ tổng quan tháng - tách riêng để đọc bộ màu của kiểu thẻ đang chọn. */
function MonthSummaryContent({
  summary,
  isLoading,
}: {
  summary: ReturnType<typeof summarizeHistory>;
  isLoading: boolean;
}) {
  const { t, language } = useTranslation();
  const card = useFeatureCardTheme();
  if (!card) {
    return null;
  }

  return (
    <>
      <Text className={['px-4 pt-[14px] text-[13px] font-medium', card.muted].join(' ')}>
        {t('history.summary.title')}
      </Text>
      <View className="flex-row pb-4 pt-[10px]">
        <Metric value={summary.trips} label={t('history.summary.trips')} isLoading={isLoading} />
        <VerticalDivider className="my-1" />
        <Metric
          value={Math.round(summary.minutes / 60)}
          label={t('history.summary.hours')}
          isLoading={isLoading}
        />
        <VerticalDivider className="my-1" />
        <Metric
          value={formatCurrency(summary.spent, language)}
          label={t('history.summary.spent')}
          isLoading={isLoading}
        />
      </View>
      {summary.saved > 0 && (
        <>
          <View className={['mx-4 h-[0.5px]', card.divider].join(' ')} />
          <Text className={['px-4 py-[11px] text-[13px]', card.muted].join(' ')}>
            {t('history.summary.saved', { amount: formatCurrency(summary.saved, language) })}
          </Text>
        </>
      )}
    </>
  );
}

/** Giữ chỗ danh sách lượt gửi lúc tải lần đầu: nhãn tháng + vài dòng cùng khung HistoryRow. */
function HistoryListSkeleton() {
  const rows = [
    { plate: '42%', time: '62%' },
    { plate: '38%', time: '55%' },
    { plate: '45%', time: '66%' },
    { plate: '40%', time: '58%' },
  ] as const;

  return (
    <>
      <SkeletonText size={13} width={96} className="mx-4 mb-[7px] mt-[26px]" />
      <Group>
        {rows.map((row, index) => (
          <React.Fragment key={index}>
            <View className="flex-row items-center gap-3 px-4 py-[12px]">
              <View className="min-w-0 flex-1">
                <SkeletonText size={16.5} width={row.plate} />
                <SkeletonText size={13.5} width={row.time} className="mt-[2px]" />
              </View>
              <View className="items-end">
                <SkeletonText size={15.5} width={64} />
                <SkeletonText size={13} width={44} className="mt-[2px]" />
              </View>
            </View>
            {index < rows.length - 1 && <Separator />}
          </React.Fragment>
        ))}
      </Group>
    </>
  );
}

/** Một lượt gửi trong danh sách: biển số và giờ vào–ra bên trái, phí và thời lượng bên phải. */
function HistoryRow({
  item,
  last,
  onPress,
}: {
  item: ParkingHistoryItem;
  last: boolean;
  onPress: () => void;
}) {
  const { t, language } = useTranslation();
  const { ios } = useTheme();

  const isActive = !item.checkOutAt;
  const isDebt = isDebtItem(item);
  const minutes = sessionMinutes(item);
  const checkIn = formatTime(new Date(item.checkInAt), language);

  const timeRange = item.checkOutAt
    ? `${checkIn} – ${formatTime(new Date(item.checkOutAt), language)}`
    : t('history.since', { time: checkIn });
  const timeLine = `${relativeDay(new Date(item.checkInAt), language, t)}, ${timeRange}`;

  const amount = isActive
    ? t('history.status.active')
    : item.isMonthlyPass
      ? t('history.monthlyPass')
      : item.fee === null
        ? t('history.pendingFee')
        : formatCurrency(item.fee, language);

  const detail = isDebt
    ? t('history.payment.debt')
    : minutes === null
      ? ''
      : formatDuration(minutes, { hour: t('common.hour'), minute: t('common.minute') });

  return (
    <>
      <PressableScale
        onPress={onPress}
        scaleTo={0.99}
        dimTo={0.7}
        className="active:bg-ios-ink/[0.05]"
      >
        <View className="flex-row items-center gap-3 px-4 py-[12px]">
          <View className="min-w-0 flex-1">
            <Text
              numberOfLines={1}
              className="text-[16.5px] font-semibold tracking-tight text-ios-label"
            >
              {item.plate}
            </Text>
            <Text numberOfLines={1} className="mt-[2px] text-[13.5px] text-ios-secondary">
              {timeLine}
            </Text>
          </View>
          <View className="items-end">
            <Text
              numberOfLines={1}
              className={[
                'text-[15.5px] font-semibold tracking-tight',
                isDebt ? 'text-ios-red' : isActive ? 'text-ios-green' : 'text-ios-label',
              ].join(' ')}
            >
              {amount}
            </Text>
            {!!detail && (
              <Text
                numberOfLines={1}
                className={[
                  'mt-[2px] text-[13px]',
                  isDebt ? 'text-ios-red' : 'text-ios-secondary',
                ].join(' ')}
              >
                {detail}
              </Text>
            )}
          </View>
          <ChevronRightIcon color={ios.tertiary} />
        </View>
      </PressableScale>
      {!last && <Separator />}
    </>
  );
}

/** Nội dung bảng chi tiết một lượt gửi. */
function HistoryDetail({ item }: { item: ParkingHistoryItem }) {
  const { t, language } = useTranslation();

  const isActive = !item.checkOutAt;
  const isDebt = isDebtItem(item);
  const minutes = sessionMinutes(item);
  const paymentKey = paymentLabelKey(item);

  const at = (iso: string) =>
    t('history.detail.at', {
      time: formatTime(new Date(iso), language),
      date: formatShortDate(new Date(iso), language),
    });

  const fee = item.isMonthlyPass
    ? t('history.monthlyPass')
    : item.fee === null
      ? t('history.pendingFee')
      : formatCurrency(item.fee, language);

  return (
    <View className="gap-4">
      <View className="flex-row items-center justify-between px-1">
        <PlateTag plate={item.plate} size="lg" />
        {isActive && <StatusPill label={t('home.session.parked')} />}
      </View>

      <Group>
        <ListRow
          title={t('history.checkIn')}
          subtitle={item.gateIn}
          value={at(item.checkInAt)}
          showChevron={false}
        />
        <ListRow
          title={t('history.checkOut')}
          subtitle={item.gateOut}
          value={item.checkOutAt ? at(item.checkOutAt) : t('history.stillParked')}
          showChevron={false}
        />
        <ListRow
          title={t('history.duration')}
          value={
            minutes === null
              ? t('history.stillParked')
              : formatDuration(minutes, { hour: t('common.hour'), minute: t('common.minute') })
          }
          showChevron={false}
          last={!item.zone && !item.slot}
        />
        {!!item.zone && (
          <ListRow
            title={t('history.detail.zone')}
            value={item.zone}
            showChevron={false}
            last={!item.slot}
          />
        )}
        {!!item.slot && (
          <ListRow title={t('history.detail.slot')} value={item.slot} showChevron={false} last />
        )}
      </Group>

      <Group>
        <ListRow
          title={t('history.fee')}
          rightSlot={
            <Text
              className={[
                'text-[16px] font-semibold',
                isDebt ? 'text-ios-red' : 'text-ios-label',
              ].join(' ')}
            >
              {fee}
            </Text>
          }
          showChevron={false}
          last={!paymentKey}
        />
        {!!paymentKey && (
          <ListRow
            title={t('history.detail.payment')}
            rightSlot={
              <Text
                className={['text-[16px]', isDebt ? 'text-ios-red' : 'text-ios-secondary'].join(
                  ' '
                )}
              >
                {t(paymentKey)}
              </Text>
            }
            showChevron={false}
            last
          />
        )}
      </Group>
    </View>
  );
}

/** Mã VietQR SePay để trả khoản nợ phí gửi xe. */
function DebtQrContent({ qr }: { qr: DebtQr }) {
  const { t } = useTranslation();
  const { ios } = useTheme();

  return (
    <View>
      <View className="mb-3 flex-row items-center justify-center gap-2">
        <ActivityIndicator size="small" color={ios.secondary} />
        <Text className="text-[12.5px] text-ios-secondary">{t('history.debt.waiting')}</Text>
      </View>
      <PaymentQrPanel payment={qr} />
    </View>
  );
}
