import React, { useEffect, useMemo, useState } from 'react';
import { ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';
import { formatCurrency, formatShortDate, useTranslation } from '../../../core/config/i18n';
import { IOS_COLORS, useTheme } from '../../../core/config/theme';
import type { RootStackScreenProps } from '../../../core/navigation/navigation.types';
import { parseMoney, paymentService } from '../../../shared/services/parking.service';
import { useAuthStore } from '../../../shared/store/auth.store';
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
  TicketIcon,
  WalletIcon,
} from '../../../shared/ui';
import type { PackageOffer } from '../libs/packages.demo';
import { DEMO_PACKAGES, toPackageOffer } from '../libs/packages.demo';
import { getApiErrorMessage } from '../../../shared/utils/api-error.util';

// ============================================================
// Thanh toán gói dịch vụ.
//
// Cổng thanh toán thật chưa có ở unipark-plus-core (chỉ có
// POST /payment/packages/:id/purchase trừ thẳng vào ví), nên hai phương thức
// VietQR và thẻ hiện chạy ở dạng mô phỏng: bấm thanh toán là chuyển sang màn
// thành công. Khi có cổng thật thì chỉ thay phần handlePay.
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

  const packageId = Number(route.params.packageId);

  useEffect(() => {
    const fallback =
      DEMO_PACKAGES.find((item) => item.id === packageId) ?? DEMO_PACKAGES[0];

    if (isBypassMode) {
      setOffer(fallback);
      return;
    }
    void (async () => {
      const [wallet, packageList] = await Promise.all([
        paymentService.getWallet().catch(() => null),
        paymentService.listPackages().catch(() => null),
      ]);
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
  const insufficient = method === 'wallet' && balance < total;

  const expiresAt = useMemo(() => {
    const date = new Date();
    date.setDate(date.getDate() + (offer?.durationDays ?? 30));
    return date;
  }, [offer?.durationDays]);

  const handlePay = async () => {
    if (!offer || insufficient) {
      return;
    }

    setIsPaying(true);
    setPayError('');
    try {
      if (!isBypassMode && method === 'wallet') {
        await paymentService.purchasePackage(offer.id);
      }
      setIsPaid(true);
    } catch (error) {
      // Không nuốt lỗi: hết tiền, gói bị ẩn, sai đối tượng... phải báo đúng cho người dùng
      setPayError(getApiErrorMessage(error, language));
    } finally {
      setIsPaying(false);
    }
  };

  if (isPaid && offer) {
    return (
      <PaymentSuccess
        name={offer.name}
        expiresAt={formatShortDate(expiresAt, language)}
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
              value={t('wallet.checkout.startNow')}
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
              subtitle={t('wallet.checkout.methods.vietqrDesc')}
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
              subtitle={t('wallet.checkout.methods.cardDesc')}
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
          disabled={insufficient || !offer}
          onPress={handlePay}
        />
      </View>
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
