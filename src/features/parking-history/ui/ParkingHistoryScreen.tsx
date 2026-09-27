import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  AppState,
  type AppStateStatus,
  Image,
  RefreshControl,
  Text,
  View,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import {
  formatCurrency,
  formatDayLabel,
  formatTime,
  useTranslation,
} from '../../../core/config/i18n';
import { IOS_COLORS, useTheme } from '../../../core/config/theme';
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
  ArrowDownLeftIcon,
  ArrowUpRightIcon,
  Badge,
  BankIcon,
  BikeIcon,
  Button,
  ChevronDownIcon,
  ChevronRightIcon,
  ClockIcon,
  CollapsibleScreen,
  EmptyState,
  Group,
  PressableScale,
  ReceiptIcon,
  Segmented,
  Separator,
  Sheet,
  ListRow,
  StatTile,
  StatusPill,
  TicketIcon,
  TrendIcon,
} from '../../../shared/ui';
import { DEMO_HISTORY, sessionMinutes, summarizeHistory } from '../libs/history.demo';

// ============================================================
// Lịch sử gửi xe.
//
// Backend chưa có endpoint liệt kê phiên đỗ của một người dùng nên màn này
// đang đọc DEMO_HISTORY - chỉ cần thay nguồn dữ liệu khi có API.
//
// Bố cục: thẻ tổng quan (phiên đang gửi + số liệu tháng) → bộ lọc → danh sách
// gom theo ngày. Danh sách nạp từng trang PAGE_SIZE lượt một để không đổ hết
// nhật ký ra màn hình ngay lần mở đầu.
// ============================================================

const PAGE_SIZE = 4;

type Filter = 'all' | 'active' | 'completed';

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

export function ParkingHistoryScreen({
  navigation,
}: MainTabScreenProps<'ParkingHistory'>) {
  const { t, language } = useTranslation();
  const { palette, isGlass } = useTheme();
  const isBypassMode = useAuthStore((s) => s.isBypassMode);

  const [filter, setFilter] = useState<Filter>('all');
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);
  const [items, setItems] = useState<ParkingHistoryItem[]>(
    isBypassMode ? DEMO_HISTORY : []
  );
  const [isInitialLoading, setIsInitialLoading] = useState(!isBypassMode);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [activeDebtQr, setActiveDebtQr] = useState<
    (TopupResult & { transactionId: number }) | null
  >(null);
  const [isLoadingQr, setIsLoadingQr] = useState(false);
  const [isCheckingPayment, setIsCheckingPayment] = useState(false);

  const handleOpenDebtQr = useCallback(
    async (transactionId: number) => {
      setIsLoadingQr(true);
      try {
        const qrResult = await paymentService.getParkingFeeDebtQr(transactionId);
        setActiveDebtQr(qrResult);
      } catch (err) {
        Alert.alert(t('common.error'), getApiErrorMessage(err, language));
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
    async (transactionId: number) => {
      try {
        await paymentService.payParkingFeeDebt(transactionId);
        await refresh();
      } catch (err) {
        Alert.alert(t('common.error'), getApiErrorMessage(err, language));
      }
    },
    [language, refresh, t]
  );

  // Xác nhận thanh toán qua WebSocket /ws/wallet - cùng 1 cơ chế dùng chung với WalletScreen
  // (usePaymentSocket), thay cho polling cũ. Chỉ kết nối trong lúc Sheet QR nợ phí đang mở.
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
    setActiveDebtQr(null);
    void confirmDebtPaidWithRetry(referenceCode).then(() => {
      if (!isMountedRef.current) return;
      Alert.alert(
        language === 'vi' ? 'Thanh toán thành công' : 'Payment Success',
        language === 'vi'
          ? `Khoản nợ phí gửi xe ${formatCurrency(amount, 'vi')} đã được thanh toán thành công.`
          : `Parking fee debt of ${formatCurrency(amount, 'en')} has been settled.`
      );
    });
  }, [paymentUpdate, activeDebtQr, language, confirmDebtPaidWithRetry]);

  const handleManualCheckPayment = useCallback(async () => {
    if (!activeDebtQr) return;
    setIsCheckingPayment(true);
    try {
      const txs = await paymentService.listTransactions();
      const target = txs.find(
        (t) =>
          t.id === activeDebtQr.transactionId ||
          (activeDebtQr.referenceCode && t.referenceCode === activeDebtQr.referenceCode)
      );

      if (target && target.status === 'SUCCESS') {
        setActiveDebtQr(null);
        await refresh();
        Alert.alert(
          language === 'vi' ? 'Thanh toán thành công' : 'Payment Success',
          language === 'vi'
            ? `Khoản nợ phí gửi xe ${formatCurrency(activeDebtQr.amount, 'vi')} đã được gạch nợ thành công.`
            : `Parking fee debt of ${formatCurrency(activeDebtQr.amount, 'en')} has been settled.`
        );
      } else {
        Alert.alert(
          language === 'vi' ? 'Chưa nhận được thanh toán' : 'Payment Pending',
          language === 'vi'
            ? 'Hệ thống chưa nhận được thông tin biến động số dư. Nếu bạn vừa chuyển khoản, vui lòng đợi vài giây để SePay xác nhận.'
            : 'Payment has not been confirmed yet. Please wait a few seconds.'
        );
      }
    } catch (err) {
      Alert.alert(t('common.error'), getApiErrorMessage(err, language));
    } finally {
      setIsCheckingPayment(false);
    }
  }, [activeDebtQr, language, refresh, t]);

  const activeSession = items.find((item) => !item.checkOutAt) ?? null;
  const summary = useMemo(() => summarizeHistory(items), [items]);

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

  // Gom theo ngày để danh sách dài vẫn đọc được mà không cần lịch riêng.
  const groups = useMemo(() => {
    const buckets = new Map<string, ParkingHistoryItem[]>();
    visibleItems.forEach((item) => {
      const label = formatDayLabel(new Date(item.checkInAt), language);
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
        <RefreshControl
          refreshing={isRefreshing}
          onRefresh={refresh}
          tintColor={isGlass ? '#ffffff' : palette.primary}
        />
      }
    >
      <View className="px-4">
        {isInitialLoading ? (
          <View className="items-center justify-center gap-2 py-16">
            <ActivityIndicator size="small" color={isGlass ? '#ffffff' : palette.primary} />
            <Text
              className={['text-[13px]', isGlass ? 'text-white/55' : 'text-ios-secondary'].join(
                ' '
              )}
            >
              {language === 'vi' ? 'Đang tải lịch sử gửi xe…' : 'Loading parking history…'}
            </Text>
          </View>
        ) : (
          <>
        {/* Tổng quan */}
        <Appear index={0}>
          <Group>
            <View className="flex-row items-center gap-3 px-4 pb-[14px] pt-4">
              <View
                className={[
                  'h-[44px] w-[44px] items-center justify-center rounded-[14px]',
                  activeSession
                    ? isGlass
                      ? 'border-[0.5px] border-white/25 bg-white/15'
                      : 'bg-primary/10'
                    : isGlass
                      ? 'bg-white/10'
                      : 'bg-ios-fill',
                ].join(' ')}
              >
                <BikeIcon
                  size={23}
                  color={
                    activeSession
                      ? isGlass
                        ? palette.primaryLight
                        : palette.primary
                      : IOS_COLORS.secondary
                  }
                />
              </View>
              <View className="min-w-0 flex-1">
                <Text
                  numberOfLines={1}
                  className={[
                    'text-[16px] font-bold tracking-tight',
                    isGlass ? 'text-white' : 'text-ios-label',
                  ].join(' ')}
                >
                  {activeSession
                    ? t('history.overview.activeTitle')
                    : t('history.overview.idleTitle')}
                </Text>
                <Text
                  numberOfLines={1}
                  className={[
                    'mt-[2px] text-[12.5px]',
                    isGlass ? 'text-white/55' : 'text-ios-secondary',
                  ].join(' ')}
                >
                  {activeSession
                    ? t('history.overview.activeDesc', {
                        time: formatTime(new Date(activeSession.checkInAt), language),
                        zone: activeSession.zone ?? '—',
                      })
                    : t('history.overview.idleDesc')}
                </Text>
              </View>
              {!!activeSession && <StatusPill label={t('home.session.parked')} />}
            </View>

            <Separator />

            <View className="gap-[10px] p-3">
              <View className="flex-row gap-[10px]">
                <StatTile
                  icon={<TrendIcon size={17} color={IOS_COLORS.green} />}
                  value={summary.trips}
                  label={t('history.overview.trips')}
                />
                <StatTile
                  icon={
                    <ClockIcon
                      size={17}
                      color={isGlass ? palette.primaryLight : palette.primary}
                      strokeWidth={2}
                    />
                  }
                  value={Math.round(summary.minutes / 60)}
                  label={t('history.overview.hours')}
                />
              </View>
              <View className="flex-row gap-[10px]">
                <StatTile
                  icon={<ReceiptIcon size={17} color={IOS_COLORS.blue} strokeWidth={2} />}
                  value={formatCurrency(summary.spent, language)}
                  label={t('history.overview.spent')}
                />
                <StatTile
                  icon={<TicketIcon size={17} color={IOS_COLORS.orange} strokeWidth={2} />}
                  value={formatCurrency(summary.saved, language)}
                  label={t('history.overview.saved')}
                  tone="primary"
                />
              </View>
            </View>
          </Group>
        </Appear>

        {/* Bộ lọc */}
        <Appear index={1} className="mt-6">
          <Segmented
            options={[
              { value: 'all', label: t('history.filter.all'), count: items.length },
              {
                value: 'active',
                label: t('history.filter.active'),
                count: items.filter((item) => !item.checkOutAt).length,
              },
              {
                value: 'completed',
                label: t('history.filter.completed'),
                count: items.filter((item) => !!item.checkOutAt).length,
              },
            ]}
            value={filter}
            onChange={changeFilter}
          />
        </Appear>

        {/* Danh sách */}
        {filtered.length === 0 ? (
          <Appear index={2}>
            <EmptyState
              icon={
                <ClockIcon
                  size={26}
                  color={isGlass ? '#ffffff' : palette.primary}
                  strokeWidth={1.9}
                />
              }
              title={t('history.emptyFiltered')}
              description={t('history.subtitle')}
            />
          </Appear>
        ) : (
          groups.map(([label, groupItems], groupIndex) => (
            <Appear key={label} index={2 + groupIndex}>
              <Text
                className={[
                  'mx-1 mb-[8px] mt-[22px] text-[12.5px] font-semibold uppercase tracking-[0.6px]',
                  isGlass ? 'text-white/50' : 'text-ios-secondary',
                ].join(' ')}
              >
                {label}
              </Text>
              <View className="gap-[10px]">
                {groupItems.map((item) => (
                  <HistoryCard
                    key={item.id}
                    item={item}
                    onTopUp={() => navigation.navigate('Wallet')}
                    onPayDebt={handlePayDebt}
                    onOpenQr={handleOpenDebtQr}
                    isLoadingQr={isLoadingQr}
                  />
                ))}
              </View>
            </Appear>
          ))
        )}

        {/* Nạp thêm */}
        {remaining > 0 && (
          <PressableScale
            onPress={() => setVisibleCount((count) => count + PAGE_SIZE)}
            scaleTo={0.97}
            className={[
              'mt-5 h-[46px] flex-row items-center justify-center gap-[7px] rounded-[16px]',
              isGlass
                ? 'border-[0.5px] border-white/25 bg-white/[0.12]'
                : 'border border-black/[0.06] bg-ios-card',
            ].join(' ')}
          >
            <Text
              className={[
                'text-[14px] font-bold tracking-tight',
                isGlass ? 'text-white' : 'text-primary',
              ].join(' ')}
            >
              {t('history.showMore', { count: Math.min(remaining, PAGE_SIZE) })}
            </Text>
            <ChevronDownIcon
              size={15}
              color={isGlass ? '#ffffff' : palette.primary}
              strokeWidth={2.4}
            />
          </PressableScale>
        )}

        {remaining === 0 && filtered.length > PAGE_SIZE && (
          <Text
            className={[
              'mt-5 text-center text-[12px]',
              isGlass ? 'text-white/40' : 'text-ios-tertiary',
            ].join(' ')}
          >
            {t('history.allLoaded')}
          </Text>
        )}
          </>
        )}
      </View>
      {/* Sheet mã VietQR SePay để thanh toán nợ phí gửi xe */}
      <Sheet
        visible={!!activeDebtQr}
        onClose={() => setActiveDebtQr(null)}
        title={language === 'vi' ? 'Thanh toán nợ phí gửi xe' : 'Pay Parking Fee'}
        description={
          language === 'vi'
            ? 'Quét mã VietQR SePay bằng ứng dụng ngân hàng bất kỳ để thanh toán. Giao dịch sẽ được gạch nợ tự động.'
            : 'Scan this VietQR code with any mobile banking app to settle the unpaid fee.'
        }
        footer={
          <View className="gap-2.5">
            <Button
              title={
                language === 'vi'
                  ? 'Kiểm tra thanh toán ngay'
                  : 'Check Payment Status'
              }
              isLoading={isCheckingPayment}
              onPress={handleManualCheckPayment}
            />
            <Button
              variant="secondary"
              title={language === 'vi' ? 'Đóng' : 'Close'}
              onPress={async () => {
                setActiveDebtQr(null);
                await refresh();
              }}
            />
          </View>
        }
      >
        {!!activeDebtQr && (
          <View className="items-center">
            <View className="rounded-[18px] bg-white p-4">
              <Image
                source={{ uri: activeDebtQr.qrCode }}
                style={{ width: 220, height: 220 }}
                resizeMode="contain"
              />
            </View>

            <View className="my-3 flex-row items-center justify-center gap-2">
              <ActivityIndicator size="small" color={IOS_COLORS.blue} />
              <Text className="text-xs text-ios-tertiary">
                {language === 'vi'
                  ? 'Đang chờ hệ thống xác nhận thanh toán...'
                  : 'Waiting for payment confirmation...'}
              </Text>
            </View>

            <View className="w-full">
              <Group>
                <ListRow
                  tint={IOS_COLORS.blue}
                  icon={<BankIcon size={17} color="#ffffff" strokeWidth={2} />}
                  title={activeDebtQr.bankAccountName || 'MBBANK'}
                  subtitle={activeDebtQr.bankAccountNumber}
                  showChevron={false}
                />
                <ListRow
                  title={language === 'vi' ? 'Số tiền' : 'Amount'}
                  value={formatCurrency(activeDebtQr.amount, language)}
                  showChevron={false}
                />
                <ListRow
                  title={language === 'vi' ? 'Nội dung CK' : 'Transfer Note'}
                  value={activeDebtQr.referenceCode}
                  showChevron={false}
                  last
                />
              </Group>
            </View>
          </View>
        )}
      </Sheet>
    </CollapsibleScreen>
  );
}

/**
 * Một lượt gửi xe. Không dùng icon lớn bên trái nữa: biển số là thông tin
 * người dùng quét mắt tìm trước tiên nên nó được đặt làm tiêu đề, giờ vào/ra
 * xếp thành hai cột cân nhau bên dưới.
 */
function paymentLabel(item: ParkingHistoryItem, language: string): string | null {
  const vi = language === 'vi';
  if (item.paymentMethod === 'ACTIVE_PACKAGE') {
    return vi ? 'Miễn phí do gói' : 'Covered by pass';
  }
  if (item.paymentMethod === 'WALLET_DEDUCTED') {
    return vi ? 'Đã trừ ví' : 'Wallet paid';
  }
  if (item.paymentMethod === 'WALLET_DEBT') {
    return item.paymentStatus === 'SUCCESS'
      ? vi
        ? 'Đã thanh toán nợ'
        : 'Debt paid'
      : vi
        ? 'Đang nợ phí'
        : 'Payment due';
  }
  if (item.paymentMethod === 'SEPAY_PENDING') {
    return vi ? 'Chờ SePay' : 'Awaiting SePay';
  }
  return null;
}

function HistoryCard({
  item,
  onTopUp,
  onPayDebt,
  onOpenQr,
  isLoadingQr,
}: {
  item: ParkingHistoryItem;
  onTopUp: () => void;
  onPayDebt: (transactionId: number) => void;
  onOpenQr: (transactionId: number) => void;
  isLoadingQr?: boolean;
}) {
  const { t, language } = useTranslation();
  const { palette, isGlass } = useTheme();

  const isActive = !item.checkOutAt;
  const minutes = sessionMinutes(item);
  const isDebt =
    item.paymentMethod === 'WALLET_DEBT' && item.paymentStatus !== 'SUCCESS';
  const paymentText = paymentLabel(item, language);

  const feeLabel =
    item.fee === null
      ? t('history.pendingFee')
      : item.isMonthlyPass
        ? t('history.monthlyPass')
        : formatCurrency(item.fee, language);

  return (
    <Group>
      <View className="px-4 pb-3 pt-[14px]">
        <View className="flex-row items-start gap-3">
          <View className="min-w-0 flex-1">
            <Text
              numberOfLines={1}
              className={[
                'text-[17px] font-bold tracking-tight',
                isGlass ? 'text-white' : 'text-ios-label',
              ].join(' ')}
            >
              {item.plate}
            </Text>
            <Text
              numberOfLines={1}
              className={[
                'mt-[2px] text-[12.5px]',
                isGlass ? 'text-white/55' : 'text-ios-secondary',
              ].join(' ')}
            >
              {[item.zone, item.slot].filter(Boolean).join(' · ') || '—'}
            </Text>
          </View>
          <Badge
            label={isActive ? t('history.status.active') : t('history.status.completed')}
            tone={isActive ? 'success' : 'info'}
          />
        </View>

        <View className="mt-[14px] flex-row items-center gap-2">
          <TimeCell
            tone="in"
            label={t('history.checkIn')}
            time={formatTime(new Date(item.checkInAt), language)}
            gate={item.gateIn}
          />
          <View
            className={[
              'h-[26px] w-[26px] items-center justify-center rounded-full',
              isGlass ? 'bg-white/10' : 'bg-ios-fill',
            ].join(' ')}
          >
            <ChevronRightIcon
              size={12}
              color={isGlass ? 'rgba(255,255,255,0.5)' : IOS_COLORS.tertiary}
              strokeWidth={2.4}
            />
          </View>
          <TimeCell
            tone="out"
            label={t('history.checkOut')}
            time={
              item.checkOutAt
                ? formatTime(new Date(item.checkOutAt), language)
                : t('history.stillParked')
            }
            gate={item.gateOut}
          />
        </View>
      </View>

      <Separator />

      <View className="flex-row items-center justify-between px-4 py-[11px]">
        <View className="flex-row items-center gap-[6px]">
          <ClockIcon
            size={14}
            color={isGlass ? 'rgba(255,255,255,0.5)' : IOS_COLORS.secondary}
            strokeWidth={2}
          />
          <Text
            className={[
              'text-[12.5px] font-medium',
              isGlass ? 'text-white/55' : 'text-ios-secondary',
            ].join(' ')}
          >
            {minutes === null
              ? t('history.stillParked')
              : formatDuration(minutes, {
                  hour: t('common.hour'),
                  minute: t('common.minute'),
                })}
          </Text>
        </View>

        <View className="items-end">
          <View className="flex-row items-center gap-[6px]">
            {item.isMonthlyPass && (
              <TicketIcon size={14} color={IOS_COLORS.orange} strokeWidth={2.1} />
            )}
            <Text
              className={[
                'text-[13.5px] font-bold tracking-tight',
                isDebt
                  ? 'text-ios-red'
                  : item.isMonthlyPass
                    ? 'text-ios-orange'
                    : isGlass
                      ? 'text-primary-light'
                      : 'text-primary',
              ].join(' ')}
            >
              {feeLabel}
            </Text>
          </View>
          {!!paymentText && (
            <Text
              numberOfLines={1}
              className={[
                'mt-[2px] text-[11px] font-semibold',
                isDebt ? 'text-ios-red' : isGlass ? 'text-white/45' : 'text-ios-tertiary',
              ].join(' ')}
            >
              {paymentText}
            </Text>
          )}
        </View>
      </View>

      {isDebt && (
        <>
          <Separator />
          <View className="flex-row gap-2 px-4 py-3">
            {!!item.paymentTransactionId && (
              <Button
                title={language === 'vi' ? 'Quét QR SePay' : 'SePay QR'}
                size="sm"
                className="flex-1"
                disabled={isLoadingQr}
                onPress={() => onOpenQr(item.paymentTransactionId!)}
              />
            )}
            {!!item.paymentTransactionId && (
              <Button
                title={language === 'vi' ? 'Trừ ví' : 'Pay wallet'}
                variant="secondary"
                size="sm"
                className="flex-1"
                onPress={() => onPayDebt(item.paymentTransactionId!)}
              />
            )}
            <Button
              title={language === 'vi' ? 'Nạp ví' : 'Top up'}
              variant="secondary"
              size="sm"
              className={item.paymentTransactionId ? 'px-3' : 'flex-1'}
              onPress={onTopUp}
            />
          </View>
        </>
      )}
    </Group>
  );
}

function TimeCell({
  tone,
  label,
  time,
  gate,
}: {
  tone: 'in' | 'out';
  label: string;
  time: string;
  gate?: string;
}) {
  const { isGlass } = useTheme();
  const color = tone === 'in' ? IOS_COLORS.green : IOS_COLORS.blue;

  return (
    <View
      className={[
        'min-w-0 flex-1 rounded-[13px] px-[11px] py-[9px]',
        isGlass ? 'bg-white/[0.08]' : 'bg-ios-fill',
      ].join(' ')}
    >
      <View className="flex-row items-center gap-[5px]">
        {tone === 'in' ? (
          <ArrowDownLeftIcon size={13} color={color} strokeWidth={2.4} />
        ) : (
          <ArrowUpRightIcon size={13} color={color} strokeWidth={2.4} />
        )}
        <Text
          numberOfLines={1}
          className={[
            'text-[11px] font-semibold',
            isGlass ? 'text-white/55' : 'text-ios-secondary',
          ].join(' ')}
        >
          {label}
        </Text>
      </View>
      <Text
        numberOfLines={1}
        className={[
          'mt-[3px] text-[15px] font-bold tracking-tight',
          isGlass ? 'text-white' : 'text-ios-label',
        ].join(' ')}
      >
        {time}
      </Text>
      {!!gate && (
        <Text
          numberOfLines={1}
          className={[
            'mt-[1px] text-[10.5px] font-medium',
            isGlass ? 'text-white/40' : 'text-ios-tertiary',
          ].join(' ')}
        >
          {gate}
        </Text>
      )}
    </View>
  );
}
