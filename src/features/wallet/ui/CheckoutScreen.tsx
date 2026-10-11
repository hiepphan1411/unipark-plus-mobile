import React, { useEffect, useMemo, useState } from 'react';
import { ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';
import { formatCurrency, formatShortDate, useTranslation } from '../../../core/config/i18n';
import { useTheme } from '../../../core/config/theme';
import type { RootStackScreenProps } from '../../../core/navigation/navigation.types';
import {
  MIN_TOPUP_AMOUNT,
  parseMoney,
  paymentService,
} from '../../../shared/services/parking.service';
import { useAuthStore } from '../../../shared/store/auth.store';
import { useLoadingStore } from '../../../shared/store/loading.store';
import { usePaymentSocket } from '../../../shared/hooks/use-payment-socket';
import type { TopupResult } from '../../../shared/models/user.model';
import { DEMO_WALLET_BALANCE } from '../../home/libs/home.demo';
import {
  Animated,
  Appear,
  BankIcon,
  BlurView,
  Button,
  CardIcon,
  CheckIcon,
  Group,
  GroupTitle,
  IOS_SPRING,
  ListRow,
  NavigationHeader,
  OptionCard,
  ScreenContainer,
  Separator,
  Sheet,
  showAlert,
  SkeletonText,
  Text,
  WalletIcon,
} from '../../../shared/ui';
import type { PackageOffer } from '../libs/packages.demo';
import { DEMO_PACKAGES, toPackageOffer } from '../libs/packages.demo';
import { CANCELLATION_POLICY } from '../libs/cancellation-policy';
import { CancellationPolicy } from './components/CancelPackageSheet';
import { getApiErrorMessage } from '../../../shared/utils/api-error.util';
import { PaymentQrPanel } from './components/PaymentQrPanel';

// ============================================================
// Thanh toán gói dịch vụ.
//
// BE chỉ có 1 cách mua gói: POST /payment/packages/:id/purchase trừ thẳng vào ví. Vì vậy:
//  - Ví: mua luôn.
//  - VietQR: nạp đúng phần còn thiếu qua SePay (tối thiểu MIN_TOPUP_AMOUNT), chờ /ws/wallet báo
//    tiền đã vào rồi tự gọi mua gói - người dùng chỉ quét 1 lần.
//  - Thẻ: BE chưa có cổng thẻ nên để "chưa hỗ trợ", không cho chọn.
// ============================================================

type Method = 'wallet' | 'vietqr' | 'card';

/** Ưu đãi sinh viên đang được cấu hình cứng ở phía sản phẩm, chưa có API. */
const STUDENT_DISCOUNT = 0;

export function CheckoutScreen({ navigation, route }: RootStackScreenProps<'Checkout'>) {
  const { t, language } = useTranslation();
  const { palette, ios, isDark } = useTheme();
  const insets = useSafeAreaInsets();
  const isBypassMode = useAuthStore((s) => s.isBypassMode);

  const [offer, setOffer] = useState<PackageOffer | null>(null);
  // Chạy thật thì không mượn số dư mẫu: khung giữ chỗ che lúc đang tải, tải lỗi thì hiện 0
  const [balance, setBalance] = useState(() => (isBypassMode ? DEMO_WALLET_BALANCE : 0));
  // Gói, giá, số dư chưa về: giữ chỗ thay vì hiện "0 đ" rồi mới nhảy sang số thật
  const [isLoading, setIsLoading] = useState(!isBypassMode);
  const [method, setMethod] = useState<Method>('wallet');
  const [isPaying, setIsPaying] = useState(false);
  const [isPaid, setIsPaid] = useState(false);
  const [payError, setPayError] = useState('');
  const [paidExpiresAt, setPaidExpiresAt] = useState<Date | null>(null);
  // Còn gói thì gói mới nối tiếp sau hạn này (BE cộng dồn), null = bắt đầu ngay
  const [currentExpiry, setCurrentExpiry] = useState<Date | null>(null);
  const [topup, setTopup] = useState<TopupResult | null>(null);
  const [isSimulating, setIsSimulating] = useState(false);

  const { latestEvent: walletUpdate } = usePaymentSocket(!!topup);

  const packageId = Number(route.params.packageId);

  useEffect(() => {
    const fallback =
      DEMO_PACKAGES.find((item) => item.id === packageId) ?? DEMO_PACKAGES[0];

    if (isBypassMode) {
      setOffer(fallback);
      return;
    }
    void (async () => {
      const [wallet, packageList, active] = await Promise.all([
        paymentService.getWallet().catch(() => null),
        paymentService.listPackages().catch(() => null),
        paymentService.getActivePackage().catch(() => null),
      ]);
      setCurrentExpiry(active ? new Date(active.expiresAt) : null);
      if (wallet) {
        setBalance(parseMoney(wallet.balance));
      }
      const matched = packageList?.find((item) => item.id === packageId);
      if (matched) {
        setOffer(toPackageOffer(matched, 0));
      } else if (packageList) {
        // Gói vừa bị Admin ẩn/xóa hoặc không dành cho vai trò này
        setOffer(null);
        setPayError(t('wallet.packageUnavailable'));
      }
      setIsLoading(false);
    })();
  }, [isBypassMode, packageId]);

  const price = offer ? parseMoney(offer.price) : 0;
  const total = Math.max(0, price - STUDENT_DISCOUNT);
  const shortfall = Math.max(0, total - balance);
  const insufficient = method === 'wallet' && shortfall > 0;
  // Số tiền cần chuyển khoản khi chọn VietQR (BE không nhận lệnh nạp dưới mức tối thiểu)
  const topupAmount = shortfall > 0 ? Math.max(shortfall, MIN_TOPUP_AMOUNT) : 0;

  const expiresAt = useMemo(() => {
    const date = new Date(currentExpiry ?? Date.now());
    date.setDate(date.getDate() + (offer?.durationDays ?? 30));
    return date;
  }, [offer?.durationDays, currentExpiry]);

  // Mua gói từ số dư ví rồi đọc lại hạn thật từ BE (không tự cộng ngày ở client)
  const completePurchase = async (packageId: number) => {
    setIsPaying(true);
    setPayError('');
    try {
      await paymentService.purchasePackage(packageId);
      const active = await paymentService.getActivePackage().catch(() => null);
      setPaidExpiresAt(active ? new Date(active.expiresAt) : null);
      setIsPaid(true);
    } catch (error) {
      // Không nuốt lỗi: hết tiền, gói bị ẩn, sai đối tượng... phải báo đúng cho người dùng
      setPayError(getApiErrorMessage(error, language));
    } finally {
      setIsPaying(false);
    }
  };

  const handlePay = async () => {
    if (!offer || insufficient) {
      return;
    }
    if (isBypassMode) {
      setIsPaid(true);
      return;
    }
    if (method === 'vietqr' && topupAmount > 0) {
      setPayError('');
      try {
        const res = await useLoadingStore
          .getState()
          .withLoading(() => paymentService.createTopup(topupAmount), t('common.loading'));
        setTopup(res);
      } catch (error) {
        setPayError(getApiErrorMessage(error, language));
      }
      return;
    }
    // Ví, hoặc VietQR nhưng số dư đã đủ - không cần chuyển khoản thêm
    await completePurchase(offer.id);
  };

  /**
   * Xác nhận trước khi trừ tiền: nhắc lại số tiền, thời hạn và điều kiện hoàn tiền để người
   * dùng biết rõ trước khi mua (không mua nhầm rồi mới biết chỉ hoàn một phần).
   */
  const confirmPay = () => {
    if (!offer || insufficient) {
      return;
    }
    const start = currentExpiry ?? new Date();
    showAlert(
      t('wallet.checkout.confirmTitle'),
      t('wallet.checkout.confirmDesc', {
        amount: formatCurrency(total, language),
        name: offer.name,
        start: formatShortDate(start, language),
        end: formatShortDate(expiresAt, language),
        hours: CANCELLATION_POLICY.fullRefundWindowHours,
        fee: CANCELLATION_POLICY.cancellationFeePercent,
      }),
      [
        { text: t('common.cancel'), style: 'cancel' },
        { text: t('wallet.checkout.confirmAction'), onPress: () => void handlePay() },
      ]
    );
  };

  // Tiền nạp đã vào ví (khớp đúng referenceCode của lần nạp này) -> mua gói luôn
  useEffect(() => {
    if (
      !walletUpdate ||
      !topup ||
      !offer ||
      walletUpdate.transaction.type !== 'TOPUP' ||
      walletUpdate.transaction.referenceCode !== topup.referenceCode
    ) {
      return;
    }
    setTopup(null);
    setBalance(parseMoney(walletUpdate.balance));
    void completePurchase(offer.id);
    // completePurchase chỉ đọc offer/language đã có trong deps
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [walletUpdate, topup, offer]);

  const simulatePaid = async () => {
    if (!topup) {
      return;
    }
    setIsSimulating(true);
    try {
      await paymentService.simulateTopupWebhook(topup.referenceCode);
    } catch (error) {
      showAlert(t('common.error'), getApiErrorMessage(error, language), undefined, { tone: 'danger' });
    } finally {
      setIsSimulating(false);
    }
  };

  if (isPaid && offer) {
    return (
      <PaymentSuccess
        name={offer.name}
        expiresAt={formatShortDate(paidExpiresAt ?? expiresAt, language)}
        onDone={() => navigation.goBack()}
      />
    );
  }

  return (
    <ScreenContainer>
      <NavigationHeader
        title={t('wallet.checkout.title')}
        subtitle={t('wallet.checkout.subtitle')}
        onBack={() => navigation.goBack()}
      />

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ padding: 16, paddingBottom: insets.bottom + 130 }}
      >
        {/* Đơn hàng */}
        <Appear index={0}>
          <Group>
            <View className="px-4 pb-[14px] pt-4">
              {isLoading ? (
                <>
                  <SkeletonText size={19} width="60%" />
                  <SkeletonText size={14} width="30%" className="mt-[2px]" />
                </>
              ) : (
                <>
                  <Text
                    numberOfLines={2}
                    className="text-[19px] font-semibold tracking-tight text-ios-label"
                  >
                    {offer?.name ?? t('wallet.packageName')}
                  </Text>
                  <Text className="mt-[2px] text-[14px] text-ios-secondary">
                    {t('wallet.perDuration', { count: offer?.durationDays ?? 30 })}
                  </Text>
                </>
              )}
            </View>

            <Separator />

            <ListRow
              title={t('wallet.checkout.startLabel')}
              value={
                isLoading
                  ? undefined
                  : currentExpiry
                    ? t('wallet.checkout.startAfter', {
                        date: formatShortDate(currentExpiry, language),
                      })
                    : t('wallet.checkout.startNow')
              }
              rightSlot={isLoading ? <SkeletonText size={16} width={130} /> : undefined}
              showChevron={false}
            />
            <ListRow
              title={t('wallet.checkout.priceLabel')}
              value={isLoading ? undefined : formatCurrency(price, language)}
              rightSlot={isLoading ? <SkeletonText size={16} width={80} /> : undefined}
              showChevron={false}
              last={STUDENT_DISCOUNT === 0}
            />
            {/* Ưu đãi bằng 0 thì ẩn dòng, tránh một dòng "− 0 đ" vô nghĩa */}
            {STUDENT_DISCOUNT > 0 && (
              <ListRow
                title={t('wallet.checkout.discountLabel')}
                value={`− ${formatCurrency(STUDENT_DISCOUNT, language)}`}
                showChevron={false}
                last
              />
            )}

            <Separator inset={0} />

            <View className="flex-row items-center justify-between px-4 py-[15px]">
              <Text className="text-[16px] font-semibold text-ios-label">
                {t('wallet.checkout.totalLabel')}
              </Text>
              {isLoading ? (
                <SkeletonText size={22} width={110} />
              ) : (
                <Text className="text-[22px] font-bold tracking-tight text-ios-label">
                  {formatCurrency(total, language)}
                </Text>
              )}
            </View>
          </Group>
        </Appear>

        {/* Phương thức */}
        <Appear index={1}>
          <GroupTitle>{t('wallet.checkout.methodTitle')}</GroupTitle>
          <View className="gap-[10px]">
            <OptionCard
              title={t('wallet.checkout.methods.wallet')}
              subtitle={t('wallet.checkout.methods.walletDesc', {
                balance: formatCurrency(balance, language),
              })}
              leading={
                <MethodIcon>
                  <WalletIcon size={24} color={palette.primary} strokeWidth={1.8} />
                </MethodIcon>
              }
              selected={method === 'wallet'}
              onPress={() => setMethod('wallet')}
              isLoading={isLoading}
            />
            <OptionCard
              title={t('wallet.checkout.methods.vietqr')}
              subtitle={
                topupAmount > 0
                  ? t('wallet.checkout.methods.vietqrTopupDesc', {
                      amount: formatCurrency(topupAmount, language),
                    })
                  : t('wallet.checkout.methods.vietqrDesc')
              }
              leading={
                <MethodIcon>
                  <BankIcon size={24} color={palette.primary} strokeWidth={1.8} />
                </MethodIcon>
              }
              selected={method === 'vietqr'}
              onPress={() => setMethod('vietqr')}
              isLoading={isLoading}
            />
            <OptionCard
              title={t('wallet.checkout.methods.card')}
              subtitle={t('wallet.checkout.methods.cardUnavailable')}
              disabled
              leading={
                <MethodIcon>
                  <CardIcon size={24} color={ios.secondary} strokeWidth={1.8} />
                </MethodIcon>
              }
              selected={method === 'card'}
              onPress={() => setMethod('card')}
            />
          </View>

          {insufficient && (
            <Text className="mx-4 mt-3 text-[13px] text-ios-red">
              {t('wallet.checkout.insufficient')}
            </Text>
          )}

          <Text className="mx-4 mt-4 text-[12.5px] leading-[17px] text-ios-secondary">
            {t('wallet.checkout.note')}
          </Text>
        </Appear>

        {/* Chính sách hủy hiện ngay trên trang thanh toán, trước khi bấm trả tiền */}
        <Appear index={2} className="mt-6">
          <CancellationPolicy
            windowHours={CANCELLATION_POLICY.fullRefundWindowHours}
            feePercent={CANCELLATION_POLICY.cancellationFeePercent}
          />
        </Appear>
      </ScrollView>

      {/* Thanh hành động dính đáy */}
      <BlurView
        intensity={70}
        tint={isDark ? 'dark' : 'light'}
        style={{ paddingBottom: insets.bottom + 12 }}
        className="absolute bottom-0 left-0 right-0 bg-ios-bg/80 px-4 pt-3"
      >
        {payError ? (
          <Text className="mb-2 text-center text-[13px] leading-[18px] text-ios-red">{payError}</Text>
        ) : null}
        <Button
          title={
            isPaying
              ? t('wallet.checkout.processing')
              : isLoading
                ? t('wallet.checkout.confirmAction')
                : t('wallet.checkout.payNow', { amount: formatCurrency(total, language) })
          }
          isLoading={isPaying}
          disabled={isLoading || insufficient || !offer || method === 'card'}
          onPress={confirmPay}
        />
      </BlurView>

      {/* Mã VietQR nạp phần còn thiếu - tiền vào là tự mua gói */}
      <Sheet
        visible={!!topup}
        onClose={() => setTopup(null)}
        title={t('wallet.checkout.qrTitle')}
        description={t('wallet.checkout.qrDesc')}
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
    </ScreenContainer>
  );
}

/** Khung cố định cho icon đầu dòng phương thức - không nền, chỉ giữ thẳng hàng. */
function MethodIcon({ children }: { children: React.ReactNode }) {
  return <View className="w-[30px] items-center">{children}</View>;
}

/** Màn xác nhận sau khi thanh toán: dấu tích bung ra bằng lò xo. */
function PaymentSuccess({
  name,
  expiresAt,
  onDone,
}: {
  name: string;
  expiresAt: string;
  onDone: () => void;
}) {
  const { t } = useTranslation();
  const { palette } = useTheme();
  const insets = useSafeAreaInsets();

  const progress = useSharedValue(0);

  useEffect(() => {
    progress.value = withSpring(1, IOS_SPRING);
  }, [progress]);

  const markStyle = useAnimatedStyle(() => ({
    opacity: progress.value,
    transform: [{ scale: 0.4 + progress.value * 0.6 }],
  }));

  return (
    <ScreenContainer>
      <View
        style={{ paddingTop: insets.top + 60, paddingBottom: insets.bottom + 24 }}
        className="flex-1 items-center px-8"
      >
        <Animated.View style={markStyle}>
          <View className="h-[88px] w-[88px] items-center justify-center rounded-full bg-primary">
            <CheckIcon size={40} color={palette.onPrimary} strokeWidth={3} />
          </View>
        </Animated.View>

        <Appear index={1}>
          <Text className="mt-8 text-center text-[28px] font-bold tracking-tighter text-ios-label">
            {t('wallet.checkout.success.title')}
          </Text>
          <Text className="mt-[10px] text-center text-[16px] leading-[22px] text-ios-secondary">
            {t('wallet.checkout.success.desc', { name, date: expiresAt })}
          </Text>
        </Appear>

        <View className="flex-1" />

        <View className="w-full">
          <Button title={t('wallet.checkout.success.cta')} onPress={onDone} />
        </View>
      </View>
    </ScreenContainer>
  );
}
