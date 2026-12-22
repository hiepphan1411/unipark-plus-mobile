import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useFocusEffect } from '@react-navigation/native';
import { RefreshControl, View } from 'react-native';
import { formatCurrency, formatShortDate, formatTime, useTranslation } from '../../../core/config/i18n';
import { useDisplaySizes, useTheme } from '../../../core/config/theme';
import type { MainTabScreenProps } from '../../../core/navigation/navigation.types';
import {
  parseMoney,
  paymentService,
  TOPUP_QUICK_AMOUNTS,
} from '../../../shared/services/parking.service';
import { useAuthStore } from '../../../shared/store/auth.store';
import { useLoadingStore } from '../../../shared/store/loading.store';
import { getApiErrorMessage } from '../../../shared/utils/api-error.util';
import { usePaymentSocket } from '../../../shared/hooks/use-payment-socket';
import type {
  ActivePackage,
  PackageRefundEligibility,
  PaymentTransaction,
  PricingRule,
  TopupResult,
} from '../../../shared/models/user.model';
import { DEMO_WALLET_BALANCE } from '../../home/libs/home.demo';
import {
  Appear,
  Badge,
  Button,
  CheckIcon,
  CollapsibleScreen,
  FeatureCard,
  Group,
  ListRow,
  PressableScale,
  SectionTitle,
  Sheet,
  showAlert,
  Skeleton,
  SkeletonRow,
  SkeletonText,
  Text,
  useFeatureCardTheme,
} from '../../../shared/ui';
import type { PackageOffer } from '../libs/packages.demo';
import {
  DEMO_ACTIVE_PACKAGE,
  DEMO_PACKAGES,
  DEMO_PRICING,
  toPackageOffer,
} from '../libs/packages.demo';
import { PaymentQrPanel } from './components/PaymentQrPanel';

export function WalletScreen({ navigation }: MainTabScreenProps<'Wallet'>) {
  const { t, language } = useTranslation();
  const { palette } = useTheme();
  const isBypassMode = useAuthStore((s) => s.isBypassMode);

  // Chạy thật thì không mượn số dư mẫu: khung giữ chỗ che lúc đang tải, tải lỗi thì hiện 0
  const [balance, setBalance] = useState(() => (isBypassMode ? DEMO_WALLET_BALANCE : 0));
  // Chạy thật thì bắt đầu rỗng - không hiện gói mẫu lẫn với gói Admin đang bán
  const [packages, setPackages] = useState<PackageOffer[]>(() => (isBypassMode ? DEMO_PACKAGES : []));
  const [activePackage, setActivePackage] = useState<ActivePackage | null>(() =>
    isBypassMode ? DEMO_ACTIVE_PACKAGE : null
  );
  const [pricing, setPricing] = useState<{ active: PricingRule | null; next: PricingRule | null }>(
    () => ({ active: isBypassMode ? DEMO_PRICING : null, next: null })
  );
  const [transactions, setTransactions] = useState<PaymentTransaction[]>([]);
  const [isRefreshing, setIsRefreshing] = useState(false);
  // Lần tải đầu chưa xong: giữ chỗ thay vì hiện "chưa có gói"/số dư 0 rồi mới nhảy sang số thật
  const [isLoading, setIsLoading] = useState(!isBypassMode);
  const [topup, setTopup] = useState<TopupResult | null>(null);
  const [isCreatingTopup, setIsCreatingTopup] = useState(false);
  // Mức nạp đang chọn; mặc định mức thứ hai (50.000 đ) - mức hay dùng nhất
  const [topUpAmount, setTopUpAmount] = useState(TOPUP_QUICK_AMOUNTS[1]);
  const [isSimulating, setIsSimulating] = useState(false);

  // Tải lại điều kiện hoàn khi vào màn/làm mới, kể cả ID gói không thay đổi.
  const [refundEligibility, setRefundEligibility] = useState<PackageRefundEligibility | null>(null);
  const [isRefundSheetOpen, setIsRefundSheetOpen] = useState(false);
  const [isSubmittingRefund, setIsSubmittingRefund] = useState(false);

  // Kết nối WebSocket /ws/wallet CHỈ trong lúc Sheet chờ chuyển khoản đang mở - tự đóng Sheet +
  // cập nhật số dư ngay khi webhook SePay báo về, không cần người dùng tự kéo-làm-mới.
  const { latestEvent: walletUpdate } = usePaymentSocket(!!topup);

  const refundSubmitting = useRef(false);
  const loadGeneration = useRef(0);

  const load = useCallback(async () => {
    const generation = ++loadGeneration.current;
    setRefundEligibility(null);
    if (isBypassMode) {
      return;
    }
    const [wallet, packageList, current, transactionList, parkingPricing] = await Promise.all([
      paymentService.getWallet().catch(() => null),
      paymentService.listPackages().catch(() => null),
      paymentService.getActivePackage().catch(() => undefined),
      paymentService.listTransactions(RECENT_TRANSACTIONS).catch(() => null),
      paymentService.getParkingPricing().catch(() => null),
    ]);
    if (generation !== loadGeneration.current) {
      return;
    }
    if (wallet) {
      setBalance(parseMoney(wallet.balance));
    }
    // Mỗi lần mở màn đều lấy lại danh mục -> Admin đổi giá/ẩn gói là thấy ngay
    if (packageList) {
      setPackages(packageList.map(toPackageOffer));
    }
    // undefined = gọi lỗi, giữ giá trị cũ; null = BE xác nhận không còn gói nào
    if (current !== undefined) {
      setActivePackage(current);
    }
    if (parkingPricing) {
      setPricing(parkingPricing);
    }
    if (transactionList) {
      setTransactions(transactionList);
    }
    setIsLoading(false);
    if (current) {
      const eligibility = await paymentService
        .checkPackageRefundEligibility(current.userPackageId)
        .catch(() => null);
      if (generation === loadGeneration.current) {
        setRefundEligibility(eligibility);
      }
    }
  }, [isBypassMode]);

  useFocusEffect(
    useCallback(() => {
      void load();
    }, [load])
  );

  const refresh = async () => {
    setIsRefreshing(true);
    try {
      await load();
    } finally {
      setIsRefreshing(false);
    }
  };

  const handleTopUp = async (amount: number) => {
    if (isBypassMode) {
      showAlert(t('common.notice'), t('settings.system.bypassDesc'));
      return;
    }

    setIsCreatingTopup(true);
    try {
      // Chỉ tạo yêu cầu + mã QR; số dư chỉ được cộng khi SePay báo tiền đã vào (effect bên dưới)
      const res = await useLoadingStore
        .getState()
        .withLoading(() => paymentService.createTopup(amount), t('common.loading'));
      setTopup(res);
    } catch (err) {
      showAlert(t('common.error'), getApiErrorMessage(err, language), undefined, { tone: 'danger' });
    } finally {
      setIsCreatingTopup(false);
    }
  };

  // Khớp đúng referenceCode để tránh nhận nhầm cập nhật của 1 giao dịch khác (vd ghi nợ phí gửi
  // xe) đang cùng lúc bắn qua cùng socket của user này.
  useEffect(() => {
    if (
      !walletUpdate ||
      !topup ||
      walletUpdate.transaction.type !== 'TOPUP' ||
      walletUpdate.transaction.referenceCode !== topup.referenceCode
    ) {
      return;
    }

    setTopup(null);
    void load();
    showAlert(
      t('common.success'),
      t('wallet.topUpSuccess', { amount: formatCurrency(topup.amount, language) }),
      undefined,
      { tone: 'success' }
    );
  }, [walletUpdate, topup, load, t, language]);

  // Cập nhật lạc quan cho công tắc phản hồi ngay; BE từ chối thì trả lại như cũ
  const toggleAutoRenew = async (autoRenew: boolean) => {
    if (!activePackage) {
      return;
    }
    const previous = activePackage;
    setActivePackage({ ...activePackage, autoRenew });
    if (isBypassMode) {
      return;
    }
    try {
      setActivePackage(await paymentService.setAutoRenew(autoRenew));
    } catch (err) {
      setActivePackage(previous);
      showAlert(t('common.error'), getApiErrorMessage(err, language), undefined, { tone: 'danger' });
    }
  };

  const openRefundSheet = () => {
    if (activePackage && refundEligibility?.eligible && !refundSubmitting.current) {
      setIsRefundSheetOpen(true);
    }
  };

  const submitRefund = async () => {
    if (!activePackage || !refundEligibility?.eligible || refundSubmitting.current) {
      return;
    }
    refundSubmitting.current = true;
    setIsSubmittingRefund(true);
    try {
      const result = await useLoadingStore
        .getState()
        .withLoading(
          () => paymentService.requestPackageRefund(activePackage.userPackageId),
          t('common.loading')
        );
      setIsRefundSheetOpen(false);
      await load();
      showAlert(
        t('wallet.refund.successWalletTitle'),
        t('wallet.refund.successWalletDesc', {
          amount: formatCurrency(result.amount, language),
        }),
        undefined,
        { tone: 'success' }
      );
    } catch (err) {
      await load();
      showAlert(t('common.error'), getApiErrorMessage(err, language), undefined, { tone: 'danger' });
    } finally {
      refundSubmitting.current = false;
      setIsSubmittingRefund(false);
    }
  };

  // Chỉ dùng khi dev: BE tự chặn endpoint này ở production. Kết quả vẫn quay về qua socket như
  // chuyển khoản thật, nên luồng xác nhận phía trên được kiểm tra đầy đủ.
  const simulatePaid = async () => {
    if (!topup) {
      return;
    }
    setIsSimulating(true);
    try {
      await paymentService.simulateTopupWebhook(topup.referenceCode);
    } catch (err) {
      showAlert(t('common.error'), getApiErrorMessage(err, language), undefined, { tone: 'danger' });
    } finally {
      setIsSimulating(false);
    }
  };

  const estimatedTrips = useMemo(
    // Chưa biết giá (đang tải, lỗi mạng) hoặc miễn phí lượt thì không ước lượng
    () =>
      pricing.active && pricing.active.basePrice > 0
        ? Math.max(0, Math.floor(balance / pricing.active.basePrice))
        : null,
    [balance, pricing.active]
  );

  return (
    <CollapsibleScreen
      title={t('wallet.title')}
      eyebrow={t('wallet.subtitle')}
      refreshControl={
        <RefreshControl refreshing={isRefreshing} onRefresh={refresh} tintColor={palette.primary} />
      }
    >
      <View className="px-4">
        {/* Số dư + nạp tiền: chọn mức trước rồi mới bấm nạp, tránh lỡ tay tạo lệnh */}
        <Appear index={0}>
          <FeatureCard className="p-5">
            <BalanceCardContent
              balance={balance}
              isLoading={isLoading}
              estimatedTrips={estimatedTrips}
              topUpAmount={topUpAmount}
              onSelectAmount={setTopUpAmount}
              onTopUp={() => handleTopUp(topUpAmount)}
              isCreatingTopup={isCreatingTopup}
            />
          </FeatureCard>
        </Appear>

        {pricing.active && (
          <Appear index={1}>
            <SectionTitle title={t('wallet.pricing.title')} />
            <Group>
              <ListRow
                title={t('wallet.pricing.perTrip')}
                value={formatCurrency(pricing.active.basePrice, language)}
              />
              <ListRow
                title={t('wallet.pricing.overnight')}
                value={`+${formatCurrency(pricing.active.overnightPenalty, language)}`}
                last={!pricing.next}
              />
              {pricing.next?.effectiveFrom && (
                <ListRow
                  title={t('wallet.pricing.nextTitle', {
                    time: formatTime(new Date(pricing.next.effectiveFrom), language),
                    date: formatShortDate(new Date(pricing.next.effectiveFrom), language),
                  })}
                  subtitle={t('wallet.pricing.nextDesc', {
                    price: formatCurrency(pricing.next.basePrice, language),
                    overnight: formatCurrency(pricing.next.overnightPenalty, language),
                  })}
                  last
                />
              )}
            </Group>
          </Appear>
        )}

        {/* Gói đang dùng */}
        <Appear index={1}>
          <SectionTitle title={t('wallet.activePackage')} />
          <Group>
            {isLoading ? (
              <SkeletonRow titleWidth="45%" subtitleWidth="75%" last />
            ) : activePackage ? (
              <>
                <ListRow
                  title={activePackage.name}
                  subtitle={t('wallet.activePackageDesc', {
                    days: activePackage.daysLeft,
                    date: formatShortDate(new Date(activePackage.expiresAt), language),
                  })}
                  showChevron={false}
                />
                <ListRow
                  title={t('wallet.autoRenew')}
                  subtitle={
                    activePackage.autoRenew
                      ? t('wallet.autoRenewOnDesc')
                      : t('wallet.autoRenewOffDesc')
                  }
                  switchValue={activePackage.autoRenew}
                  onSwitchChange={(value) => void toggleAutoRenew(value)}
                  last={!activePackage.renewable && !refundEligibility?.eligible}
                />
                {/* Chỉ cho gia hạn khi sắp hết (BE trả renewable) - gia hạn sẽ nối tiếp hạn cũ */}
                {activePackage.renewable && (
                  <ListRow
                    title={t('wallet.renewNow')}
                    centered
                    last={!refundEligibility?.eligible}
                    onPress={() =>
                      navigation.navigate('Checkout', {
                        packageId: String(activePackage.packageId),
                      })
                    }
                  />
                )}
                {refundEligibility?.eligible && (
                  <ListRow
                    title={t('wallet.refund.requestCta')}
                    destructive
                    centered
                    onPress={openRefundSheet}
                    last
                  />
                )}
              </>
            ) : (
              <ListRow
                title={t('wallet.noPackage')}
                subtitle={t('wallet.noPackageDesc')}
                showChevron={false}
                last
              />
            )}
          </Group>
        </Appear>

        {/* Danh mục gói */}
        <Appear index={2}>
          <SectionTitle title={t('wallet.packagesTitle')} subtitle={t('wallet.packagesSubtitle')} />
          <View className="gap-3">
            {isLoading && (
              <>
                <PackageCardSkeleton />
                <PackageCardSkeleton />
              </>
            )}
            {!isLoading && packages.length === 0 && (
              <Group>
                <Text className="px-4 py-6 text-center text-[14px] text-ios-secondary">
                  {t('wallet.noPackages')}
                </Text>
              </Group>
            )}
            {packages.map((offer) => (
              <PackageCard
                key={offer.id}
                offer={offer}
                isActive={offer.id === activePackage?.packageId}
                canRenew={!!activePackage?.renewable}
                onSelect={() =>
                  navigation.navigate('Checkout', { packageId: String(offer.id) })
                }
              />
            ))}
          </View>
          <Text className="mt-3 px-4 text-[12.5px] leading-[17px] text-ios-secondary">
            {t('wallet.packageDesc')}
          </Text>
        </Appear>

        {isLoading && (
          <Appear index={3}>
            <SectionTitle title={t('wallet.transactions.title')} />
            <Group>
              <SkeletonRow titleWidth="50%" subtitleWidth="30%" value />
              <SkeletonRow titleWidth="40%" subtitleWidth="35%" value />
              <SkeletonRow titleWidth="55%" subtitleWidth="30%" value last />
            </Group>
          </Appear>
        )}

        {!isLoading && transactions.length > 0 && (
          <Appear index={3}>
            <SectionTitle title={t('wallet.transactions.title')} />
            <Group>
              {transactions.map((item, index) => {
                const incoming = isIncoming(item);
                return (
                  <ListRow
                    key={item.id}
                    title={t(transactionTitleKey(item))}
                    subtitle={
                      item.status === 'SUCCESS'
                        ? formatShortDate(new Date(item.createdAt), language)
                        : t('wallet.transactions.withStatus', {
                            date: formatShortDate(new Date(item.createdAt), language),
                            status: t(`wallet.transactions.status.${item.status}`),
                          })
                    }
                    rightSlot={
                      <Text
                        className={[
                          'text-[16px] font-medium tracking-tight',
                          incoming ? 'text-ios-green' : 'text-ios-label',
                        ].join(' ')}
                      >
                        {`${incoming ? '+' : '−'}${formatCurrency(parseMoney(item.amount), language)}`}
                      </Text>
                    }
                    showChevron={false}
                    last={index === transactions.length - 1}
                  />
                );
              })}
            </Group>
          </Appear>
        )}
      </View>

      {/* Mã VietQR để chuyển khoản nạp ví */}
      <Sheet
        visible={!!topup}
        onClose={() => setTopup(null)}
        title={t('wallet.topupTitle')}
        description={t('wallet.topupDesc')}
        footer={
          <View className="gap-[10px]">
            <Text className="text-center text-[12.5px] text-ios-secondary">
              {t('wallet.waitingTransfer')}
            </Text>
            {__DEV__ && (
              <Button
                title={t('wallet.devSimulate')}
                variant="secondary"
                isLoading={isSimulating}
                onPress={simulatePaid}
              />
            )}
            <Button title={t('common.close')} variant="neutral" onPress={() => setTopup(null)} />
          </View>
        }
      >
        {!!topup && <PaymentQrPanel payment={topup} />}
      </Sheet>

      <Sheet
        visible={isRefundSheetOpen}
        onClose={() => {
          if (!refundSubmitting.current) {
            setIsRefundSheetOpen(false);
          }
        }}
        title={t('wallet.refund.sheetTitle')}
        description={
          refundEligibility
            ? t('wallet.refund.sheetDesc', {
                amount: formatCurrency(refundEligibility.amount, language),
              })
            : undefined
        }
        footer={
          <Button
            title={t('wallet.refund.submit')}
            isLoading={isSubmittingRefund}
            disabled={isSubmittingRefund || !refundEligibility?.eligible}
            onPress={() => void submitRefund()}
          />
        }
      >
        <View className="gap-3">
          <Text className="text-[16px] font-semibold text-ios-label">
            {activePackage?.name}
          </Text>
          {refundEligibility && (
            <Text className="text-[12.5px] text-ios-secondary">
              {t('wallet.refund.deadlineHint', {
                date: new Date(refundEligibility.deadline).toLocaleString(
                  language === 'vi' ? 'vi-VN' : 'en-US'
                ),
              })}
            </Text>
          )}
        </View>
      </Sheet>
    </CollapsibleScreen>
  );
}

const RECENT_TRANSACTIONS = 5;

/**
 * Nội dung thẻ số dư: số dư, ước số lượt, chọn mức nạp rồi mới bấm nạp (tránh lỡ tay tạo
 * lệnh). Tách riêng để đọc được bộ màu của kiểu thẻ tổng quan đang chọn.
 */
function BalanceCardContent({
  balance,
  isLoading,
  estimatedTrips,
  topUpAmount,
  onSelectAmount,
  onTopUp,
  isCreatingTopup,
}: {
  balance: number;
  isLoading: boolean;
  /** null = chưa biết giá lượt, không hiện ước lượng. */
  estimatedTrips: number | null;
  topUpAmount: number;
  onSelectAmount: (amount: number) => void;
  onTopUp: () => void;
  isCreatingTopup: boolean;
}) {
  const { t, language } = useTranslation();
  const card = useFeatureCardTheme();
  const { component } = useDisplaySizes();
  if (!card) {
    return null;
  }

  return (
    <>
      <Text className={['text-[15px] font-medium', card.muted].join(' ')}>
        {t('wallet.balanceLabel')}
      </Text>
      {isLoading ? (
        <>
          <SkeletonText size={40} lineHeight={46} width="62%" className="mt-[6px]" />
          <SkeletonText size={14} width="45%" className="mt-[2px]" />
        </>
      ) : (
        <>
          <Text
            numberOfLines={1}
            adjustsFontSizeToFit
            className={[
              'mt-[6px] text-[40px] font-bold leading-[46px] tracking-tighter',
              card.highlight,
            ].join(' ')}
          >
            {formatCurrency(balance, language)}
          </Text>
          {estimatedTrips !== null && (
            <Text className={['mt-[2px] text-[14px]', card.muted].join(' ')}>
              {t('wallet.estimateTrips', { count: estimatedTrips })}
            </Text>
          )}
        </>
      )}

      <Text className={['mt-5 text-[13px] font-medium', card.muted].join(' ')}>
        {t('wallet.quickTopUp')}
      </Text>
      <View className="mt-2 flex-row gap-2">
        {TOPUP_QUICK_AMOUNTS.map((amount) => {
          const active = amount === topUpAmount;
          return (
            <PressableScale
              key={amount}
              grow
              onPress={() => onSelectAmount(amount)}
              scaleTo={0.94}
              accessibilityRole="radio"
              accessibilityState={{ selected: active }}
              contentStyle={{ height: Math.round(40 * component) }}
              // Mức đang chọn chỉ đậm hơn + viền, để nút Nạp bên dưới vẫn là điểm nhấn chính.
              className={[
                'items-center justify-center rounded-full border-[1.5px]',
                active ? card.chipActive : card.chip,
              ].join(' ')}
            >
              <Text
                className={[
                  'text-[14px] tracking-tight',
                  active ? ['font-bold', card.chipActiveText].join(' ') : ['font-medium', card.chipText].join(' '),
                ].join(' ')}
              >
                {t('wallet.amountShort', { value: amount / 1000 })}
              </Text>
            </PressableScale>
          );
        })}
      </View>

      <Button
        title={t('wallet.topUpAmount', { amount: formatCurrency(topUpAmount, language) })}
        className="mt-4"
        size="md"
        variant={card.primaryButton}
        onPress={onTopUp}
        isLoading={isCreatingTopup}
      />
    </>
  );
}

/** Khoá i18n tiêu đề giao dịch - nợ phí gửi xe (PENDING) tách riêng để người dùng nhận ra. */
function transactionTitleKey(item: PaymentTransaction): string {
  if (item.type === 'PARKING_FEE' && item.status === 'PENDING') {
    return 'wallet.transactions.types.PARKING_FEE_DEBT';
  }
  return `wallet.transactions.types.${item.type}`;
}

/** Tiền vào ví: nạp và hoàn tiền; còn lại là tiền ra. */
function isIncoming(item: PaymentTransaction): boolean {
  return item.type === 'TOPUP' || item.type === 'REFUND';
}

/** Giữ chỗ một thẻ gói - cùng khung với PackageCard để danh mục thật thay vào không xô. */
function PackageCardSkeleton() {
  const { component } = useDisplaySizes();

  return (
    <Group>
      <View className="p-5">
        <SkeletonText size={17} width="50%" />
        <SkeletonText size={26} width="42%" className="mt-[6px]" />
        <SkeletonText size={14} lineHeight={20} width="88%" className="mt-[10px]" />
        <View className="mt-[12px] gap-[8px]">
          {(['70%', '58%', '64%'] as const).map((width) => (
            <View key={width} className="flex-row items-center gap-[10px]">
              <Skeleton width={15} height={15} radius={8} />
              <SkeletonText size={14.5} width={width} className="min-w-0 flex-1" />
            </View>
          ))}
        </View>
        <Skeleton height={Math.round(44 * component)} radius={999} className="mt-5" />
      </View>
    </Group>
  );
}

/** Thẻ một gói: tên, giá, quyền lợi và nút chuyển sang màn thanh toán. */
function PackageCard({
  offer,
  isActive,
  canRenew,
  onSelect,
}: {
  offer: PackageOffer;
  isActive: boolean;
  /** Gói đang dùng chỉ cho bấm "Gia hạn" khi sắp hết; gói khác vẫn mua được (cộng dồn). */
  canRenew: boolean;
  onSelect: () => void;
}) {
  const { t, language } = useTranslation();
  const { palette } = useTheme();

  const price = parseMoney(offer.price);
  const finalPrice = offer.finalPrice ? parseMoney(offer.finalPrice) : price;
  const tag = isActive ? t('wallet.currentPlan') : offer.popular ? t('wallet.popular') : null;

  return (
    <Group>
      <View className="p-5">
        <View className="flex-row items-start gap-3">
          <Text
            numberOfLines={2}
            className="min-w-0 flex-1 text-[17px] font-semibold tracking-tight text-ios-label"
          >
            {offer.name}
          </Text>
          {!!tag && <Badge label={tag} tone={isActive ? 'success' : 'primary'} />}
        </View>

        <View className="mt-[6px] flex-row items-baseline gap-[5px]">
          <Text className="text-[26px] font-bold tracking-tighter text-ios-label">
            {formatCurrency(finalPrice, language)}
          </Text>
          <Text className="text-[14px] text-ios-secondary">
            {t('wallet.perDuration', { count: offer.durationDays })}
          </Text>
        </View>
        {finalPrice < price && (
          <Text className="mt-[2px] text-[13px] text-ios-secondary">
            <Text className="text-[13px] text-ios-secondary line-through">{formatCurrency(price, language)}</Text>
            {'  '}
            {t('wallet.reputationDiscount', { percent: offer.discountPercent ?? 0 })}
          </Text>
        )}

        {offer.description ? (
          <Text className="mt-[10px] text-[14px] leading-[20px] text-ios-secondary">
            {offer.description}
          </Text>
        ) : null}

        {offer.featureKeys.length > 0 && (
          <View className="mt-[12px] gap-[8px]">
            {offer.featureKeys.map((key) => (
              <View key={key} className="flex-row items-center gap-[10px]">
                <CheckIcon size={15} color={palette.primary} strokeWidth={2.6} />
                <Text numberOfLines={2} className="min-w-0 flex-1 text-[14.5px] text-ios-label">
                  {t(key)}
                </Text>
              </View>
            ))}
          </View>
        )}

        <Button
          title={
            isActive
              ? canRenew
                ? t('wallet.renew')
                : t('wallet.inUse')
              : t('wallet.choosePackage')
          }
          variant={offer.popular && !isActive ? 'primary' : 'secondary'}
          size="md"
          className="mt-5"
          disabled={isActive && !canRenew}
          onPress={onSelect}
        />
      </View>
    </Group>
  );
}
