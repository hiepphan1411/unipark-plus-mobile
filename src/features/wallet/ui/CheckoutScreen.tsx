import React, { useEffect, useMemo, useState } from 'react';
import { Alert, Image, ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';
import { formatCurrency, formatShortDate, useTranslation } from '../../../core/config/i18n';
import { IOS_COLORS, useTheme } from '../../../core/config/theme';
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
  TicketIcon,
  WalletIcon,
} from '../../../shared/ui';
import type { PackageOffer } from '../libs/packages.demo';
import { DEMO_PACKAGES, toPackageOffer } from '../libs/packages.demo';
import { getApiErrorMessage } from '../../../shared/utils/api-error.util';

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
  const { palette, isGlass } = useTheme();
  const insets = useSafeAreaInsets();
  const isBypassMode = useAuthStore((s) => s.isBypassMode);

  const [offer, setOffer] = useState<PackageOffer | null>(null);
  const [balance, setBalance] = useState(DEMO_WALLET_BALANCE);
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
      Alert.alert(t('common.error'), getApiErrorMessage(error, language));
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
            <View className="flex-row items-center gap-3 p-4">
              <View
                className={[
                  'h-[46px] w-[46px] items-center justify-center rounded-[15px]',
                  isGlass ? 'border-[0.5px] border-white/25 bg-white/15' : 'bg-primary/10',
                ].join(' ')}
              >
                <TicketIcon
                  size={22}
                  color={isGlass ? palette.primaryLight : palette.primary}
                  strokeWidth={2}
                />
              </View>
              <View className="min-w-0 flex-1">
                <Text
                  numberOfLines={1}
                  className={[
                    'text-[17px] font-bold tracking-tight',
                    isGlass ? 'text-white' : 'text-ios-label',
                  ].join(' ')}
                >
                  {offer?.name ?? t('wallet.packageName')}
                </Text>
                <Text
                  className={[
                    'mt-[2px] text-[12.5px]',
                    isGlass ? 'text-white/55' : 'text-ios-secondary',
                  ].join(' ')}
                >
                  {t('wallet.perDuration', { count: offer?.durationDays ?? 30 })}
                </Text>
              </View>
            </View>

            <Separator />

            <ListRow
              title={t('wallet.checkout.startLabel')}
              value={
                currentExpiry
                  ? t('wallet.checkout.startAfter', {
                      date: formatShortDate(currentExpiry, language),
                    })
                  : t('wallet.checkout.startNow')
              }
              showChevron={false}
            />
            <ListRow
              title={t('wallet.checkout.priceLabel')}
              value={formatCurrency(price, language)}
              showChevron={false}
            />
            <ListRow
              title={t('wallet.checkout.discountLabel')}
              value={`− ${formatCurrency(STUDENT_DISCOUNT, language)}`}
              showChevron={false}
              last
            />

            <Separator />

            <View className="flex-row items-center justify-between px-4 py-[15px]">
              <Text
                className={[
                  'text-[15px] font-semibold',
                  isGlass ? 'text-white/70' : 'text-ios-secondary',
                ].join(' ')}
              >
                {t('wallet.checkout.totalLabel')}
              </Text>
              <Text
                className={[
                  'text-[22px] font-extrabold tracking-tighter',
                  isGlass ? 'text-white' : 'text-ios-label',
                ].join(' ')}
              >
                {formatCurrency(total, language)}
              </Text>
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
                <MethodIcon tone="primary">
                  <WalletIcon
                    size={19}
                    color={isGlass ? '#ffffff' : palette.primary}
                    strokeWidth={2}
                  />
                </MethodIcon>
              }
              selected={method === 'wallet'}
              onPress={() => setMethod('wallet')}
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
                <MethodIcon tone="blue">
                  <BankIcon size={19} color={IOS_COLORS.blue} strokeWidth={2} />
                </MethodIcon>
              }
              selected={method === 'vietqr'}
              onPress={() => setMethod('vietqr')}
            />
            <OptionCard
              title={t('wallet.checkout.methods.card')}
              subtitle={t('wallet.checkout.methods.cardUnavailable')}
              disabled
              leading={
                <MethodIcon tone="indigo">
                  <CardIcon size={19} color={IOS_COLORS.indigo} strokeWidth={2} />
                </MethodIcon>
              }
              selected={method === 'card'}
              onPress={() => setMethod('card')}
            />
          </View>

          {insufficient && (
            <Text className="ml-1 mt-3 text-[13px] font-medium text-ios-red">
              {t('wallet.checkout.insufficient')}
            </Text>
          )}

          <Text
            className={[
              'mt-4 px-1 text-[12px] leading-[17px]',
              isGlass ? 'text-white/40' : 'text-ios-tertiary',
            ].join(' ')}
          >
            {t('wallet.checkout.note')}
          </Text>
        </Appear>
      </ScrollView>

      {/* Thanh hành động dính đáy */}
      <View
        style={{ paddingBottom: insets.bottom + 12 }}
        className={[
          'absolute bottom-0 left-0 right-0 border-t-[0.5px] px-4 pt-3',
          isGlass ? 'border-white/15 bg-glass-deep/85' : 'border-ios-separator bg-ios-bg/95',
        ].join(' ')}
      >
        {payError ? (
          <Text className="mb-2 text-center text-[13px] leading-[18px] text-ios-red">{payError}</Text>
        ) : null}
        <Button
          title={
            isPaying
              ? t('wallet.checkout.processing')
              : t('wallet.checkout.payNow', { amount: formatCurrency(total, language) })
          }
          isLoading={isPaying}
          disabled={insufficient || !offer || method === 'card'}
          onPress={handlePay}
        />
      </View>

      {/* Mã VietQR nạp phần còn thiếu - tiền vào là tự mua gói */}
      <Sheet
        visible={!!topup}
        onClose={() => setTopup(null)}
        title={t('wallet.checkout.qrTitle')}
        description={t('wallet.checkout.qrDesc')}
        footer={
          <View className="gap-2">
            <Text
              className={[
                'text-center text-[12.5px]',
                isGlass ? 'text-white/60' : 'text-ios-secondary',
              ].join(' ')}
            >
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
            <Button title={t('common.close')} onPress={() => setTopup(null)} />
          </View>
        }
      >
        {!!topup && (
          <View className="items-center">
            <View className="rounded-[18px] bg-white p-4">
              <Image
                source={{ uri: topup.qrCode }}
                style={{ width: 220, height: 220 }}
                resizeMode="contain"
              />
            </View>
            <View className="mt-4 w-full">
              <Group>
                <ListRow
                  tint={IOS_COLORS.blue}
                  icon={<BankIcon size={17} color="#ffffff" strokeWidth={2} />}
                  title={topup.bankAccountName}
                  subtitle={topup.bankAccountNumber}
                  showChevron={false}
                />
                <ListRow
                  title={t('wallet.checkout.qrAmount')}
                  value={formatCurrency(topup.amount, language)}
                  showChevron={false}
                />
                <ListRow
                  title={t('wallet.transferNote')}
                  value={topup.referenceCode}
                  showChevron={false}
                  last
                />
              </Group>
            </View>
          </View>
        )}
      </Sheet>
    </ScreenContainer>
  );
}

function MethodIcon({
  children,
  tone,
}: {
  children: React.ReactNode;
  tone: 'primary' | 'blue' | 'indigo';
}) {
  const { isGlass } = useTheme();

  const lightClass =
    tone === 'blue' ? 'bg-ios-blue/[0.12]' : tone === 'indigo' ? 'bg-ios-indigo/[0.12]' : 'bg-primary/10';

  return (
    <View
      className={[
        'h-[42px] w-[42px] items-center justify-center rounded-[14px]',
        isGlass ? 'border-[0.5px] border-white/[0.22] bg-white/[0.12]' : lightClass,
      ].join(' ')}
    >
      {children}
    </View>
  );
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
  const { palette, isGlass } = useTheme();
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
          <View
            className={[
              'h-[104px] w-[104px] items-center justify-center rounded-full',
              isGlass ? 'border-[0.5px] border-white/30 bg-white/20' : 'bg-primary/10',
            ].join(' ')}
          >
            <View
              className={[
                'h-[74px] w-[74px] items-center justify-center rounded-full',
                isGlass ? 'bg-white' : 'bg-primary',
              ].join(' ')}
            >
              <CheckIcon
                size={36}
                color={isGlass ? palette.glassDeep : palette.onPrimary}
                strokeWidth={3}
              />
            </View>
          </View>
        </Animated.View>

        <Appear index={1}>
          <Text
            className={[
              'mt-8 text-center text-[28px] font-bold tracking-tighter',
              isGlass ? 'text-white' : 'text-ios-label',
            ].join(' ')}
          >
            {t('wallet.checkout.success.title')}
          </Text>
          <Text
            className={[
              'mt-[10px] text-center text-[15px] leading-[21px]',
              isGlass ? 'text-white/65' : 'text-ios-secondary',
            ].join(' ')}
          >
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
