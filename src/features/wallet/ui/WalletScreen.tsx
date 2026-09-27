import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useFocusEffect } from '@react-navigation/native';
import { Alert, Image, RefreshControl, Text, View } from 'react-native';
import { formatCurrency, formatShortDate, useTranslation } from '../../../core/config/i18n';
import { IOS_COLORS, useTheme } from '../../../core/config/theme';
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
  PaymentTransaction,
  TopupResult,
} from '../../../shared/models/user.model';
import { DEMO_WALLET_BALANCE } from '../../home/libs/home.demo';
import {
  Appear,
  BankIcon,
  Button,
  CheckIcon,
  CollapsibleScreen,
  Group,
  InfinityIcon,
  ListRow,
  PlusIcon,
  PressableScale,
  SectionTitle,
  Separator,
  Sheet,
  TicketIcon,
  WalletIcon,
} from '../../../shared/ui';
import type { PackageOffer } from '../libs/packages.demo';
import {
  DEMO_ACTIVE_PACKAGE,
  DEMO_PACKAGES,
  FLAT_FEE_PER_TRIP,
  toPackageOffer,
} from '../libs/packages.demo';

// ============================================================
// Ví & Gói: số dư, nạp nhanh bằng mã VietQR và danh mục gói tháng.
//
// Gói tháng hiển thị dạng thẻ đăng ký (tên, giá, quyền lợi) thay cho danh
// sách dòng như trước; bấm "Thanh toán" là sang màn Checkout riêng.
// ============================================================

function transactionTitle(item: PaymentTransaction, language: string): string {
  const vi = language === 'vi';
  if (item.type === 'PARKING_FEE') {
    return item.status === 'PENDING'
      ? vi
        ? 'Nợ phí gửi xe'
        : 'Parking fee due'
      : vi
        ? 'Phí gửi xe'
        : 'Parking fee';
  }
  if (item.type === 'TOPUP') return vi ? 'Nạp ví' : 'Wallet top-up';
  if (item.type === 'PACKAGE_PURCHASE') {
    return vi ? 'Mua gói tháng' : 'Package purchase';
  }
  return vi ? 'Hoàn tiền' : 'Refund';
}

function transactionStatus(item: PaymentTransaction, language: string): string {
  const vi = language === 'vi';
  if (item.status === 'PENDING') return vi ? 'Đang chờ' : 'Pending';
  if (item.status === 'FAILED') return vi ? 'Thất bại' : 'Failed';
  return vi ? 'Hoàn tất' : 'Done';
}

export function WalletScreen({ navigation }: MainTabScreenProps<'Wallet'>) {
  const { t, language } = useTranslation();
  const { palette, isGlass } = useTheme();
  const isBypassMode = useAuthStore((s) => s.isBypassMode);

  const [balance, setBalance] = useState(DEMO_WALLET_BALANCE);
  const [packages, setPackages] = useState<PackageOffer[]>(DEMO_PACKAGES);
  const [transactions, setTransactions] = useState<PaymentTransaction[]>([]);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [topup, setTopup] = useState<TopupResult | null>(null);
  const [isCreatingTopup, setIsCreatingTopup] = useState(false);

  // Kết nối WebSocket /ws/wallet CHỈ trong lúc Sheet chờ chuyển khoản đang mở - tự đóng Sheet +
  // cập nhật số dư ngay khi webhook SePay báo về, không cần người dùng tự kéo-làm-mới nữa.
  const { latestEvent: walletUpdate } = usePaymentSocket(!!topup);

  const load = useCallback(async () => {
    if (isBypassMode) {
      return;
    }
    const [wallet, packageList, transactionList] = await Promise.all([
      paymentService.getWallet().catch(() => null),
      paymentService.listPackages().catch(() => null),
      paymentService.listTransactions().catch(() => null),
    ]);
    if (wallet) {
      setBalance(parseMoney(wallet.balance));
    }
    // Danh mục rỗng thì giữ gói mẫu, tránh màn hình trống trơn lúc demo.
    if (packageList && packageList.length > 0) {
      setPackages(packageList.map(toPackageOffer));
    }
    if (transactionList) {
      setTransactions(transactionList);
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
      Alert.alert(t('common.notice'), t('settings.system.bypassDesc'));
      return;
    }

    setIsCreatingTopup(true);
    try {
      const res = await useLoadingStore
        .getState()
        .withLoading(() => paymentService.createTopup(amount), t('common.loading'));
      setTopup(res);
    } catch (err) {
      Alert.alert(t('common.error'), getApiErrorMessage(err, language));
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
    Alert.alert(
      t('common.success'),
      t('wallet.topUpSuccess', { amount: formatCurrency(topup.amount, language) })
    );
  }, [walletUpdate, topup, load, t, language]);

  const estimatedTrips = useMemo(
    () => Math.max(0, Math.floor(balance / FLAT_FEE_PER_TRIP)),
    [balance]
  );

  const activePackage = DEMO_ACTIVE_PACKAGE;

  return (
    <CollapsibleScreen
      title={t('wallet.title')}
      eyebrow={t('wallet.subtitle')}
      refreshControl={
        <RefreshControl
          refreshing={isRefreshing}
          onRefresh={refresh}
          tintColor={isGlass ? '#ffffff' : palette.primary}
        />
      }
    >
      <View className="px-4">
        {/* Số dư */}
        <Appear index={0}>
          <Group>
            <View className="px-4 pb-[15px] pt-4">
              <View className="flex-row items-center gap-2">
                <WalletIcon
                  size={16}
                  color={isGlass ? palette.primaryLight : palette.primary}
                  strokeWidth={2}
                />
                <Text
                  className={[
                    'text-[12.5px] font-semibold tracking-tight',
                    isGlass ? 'text-white/60' : 'text-ios-secondary',
                  ].join(' ')}
                >
                  {t('wallet.balanceLabel')}
                </Text>
              </View>

              <Text
                className={[
                  'mt-[6px] text-[36px] font-bold leading-[40px] tracking-tighter',
                  isGlass ? 'text-white' : 'text-ios-label',
                ].join(' ')}
              >
                {formatCurrency(balance, language)}
              </Text>
              <Text
                className={[
                  'mt-[4px] text-[12.5px]',
                  isGlass ? 'text-white/50' : 'text-ios-secondary',
                ].join(' ')}
              >
                {t('wallet.estimateTrips', { count: estimatedTrips })}
              </Text>

              <View className="mt-[14px] flex-row flex-wrap gap-2">
                {TOPUP_QUICK_AMOUNTS.map((amount) => (
                  <PressableScale
                    key={amount}
                    onPress={() => handleTopUp(amount)}
                    disabled={isCreatingTopup}
                    scaleTo={0.93}
                    style={{ width: '23%' }}
                    className={[
                      'h-10 items-center justify-center rounded-[12px]',
                      isGlass
                        ? 'border-[0.5px] border-white/25 bg-white/[0.12]'
                        : 'bg-primary/10',
                    ].join(' ')}
                  >
                    <Text
                      className={[
                        'text-[13.5px] font-bold tracking-tight',
                        isGlass ? 'text-white' : 'text-primary',
                      ].join(' ')}
                    >
                      +{amount / 1000}k
                    </Text>
                  </PressableScale>
                ))}
              </View>
            </View>

            <Separator />

            <View className="p-3">
              <Button
                title={t('wallet.topUpCta')}
                size="md"
                leftIcon={
                  <PlusIcon
                    size={15}
                    color={isGlass ? palette.glassDeep : palette.onPrimary}
                    strokeWidth={2.5}
                  />
                }
                onPress={() => handleTopUp(TOPUP_QUICK_AMOUNTS[1])}
                isLoading={isCreatingTopup}
              />
            </View>
          </Group>
        </Appear>

        {/* Gói đang dùng */}
        <Appear index={1}>
          <SectionTitle title={t('wallet.activePackage')} />
          <Group>
            <ListRow
              tint={IOS_COLORS.orange}
              icon={<TicketIcon size={17} color="#ffffff" strokeWidth={2.1} />}
              title={activePackage.name}
              subtitle={t('wallet.activePackageDesc', {
                days: activePackage.daysLeft,
                date: formatShortDate(new Date(activePackage.expiresAt), language),
              })}
              value={t('wallet.renew')}
              onPress={() =>
                navigation.navigate('Checkout', {
                  packageId: String(activePackage.packageId),
                })
              }
              last
            />
          </Group>
        </Appear>

        {/* Danh mục gói */}
        <Appear index={2}>
          <SectionTitle
            title={t('wallet.packagesTitle')}
            subtitle={t('wallet.packagesSubtitle')}
          />
          <View className="gap-3">
            {packages.map((offer) => (
              <PackageCard
                key={offer.id}
                offer={offer}
                isActive={offer.id === activePackage.packageId}
                onSelect={() =>
                  navigation.navigate('Checkout', { packageId: String(offer.id) })
                }
              />
            ))}
          </View>
        </Appear>

        {transactions.length > 0 && (
          <Appear index={3}>
            <SectionTitle
              title={language === 'vi' ? 'Giao dịch gần đây' : 'Recent transactions'}
            />
            <Group>
              {transactions.slice(0, 5).map((item, index, arr) => (
                <ListRow
                  key={item.id}
                  title={transactionTitle(item, language)}
                  subtitle={transactionStatus(item, language)}
                  value={formatCurrency(parseMoney(item.amount), language)}
                  showChevron={false}
                  last={index === arr.length - 1}
                />
              ))}
            </Group>
          </Appear>
        )}

        <Text
          className={[
            'mt-4 px-1 text-[12px] leading-[17px]',
            isGlass ? 'text-white/40' : 'text-ios-tertiary',
          ].join(' ')}
        >
          {t('wallet.packageDesc')}
        </Text>
      </View>

      {/* Mã VietQR để chuyển khoản nạp ví */}
      <Sheet
        visible={!!topup}
        onClose={() => setTopup(null)}
        title={t('wallet.topupTitle')}
        description={t('wallet.topupDesc')}
        footer={<Button title={t('common.close')} onPress={() => setTopup(null)} />}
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
                  title={t('wallet.quickTopUp')}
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
    </CollapsibleScreen>
  );
}

/** Thẻ đăng ký một gói: tên, giá, quyền lợi và nút chuyển sang màn thanh toán. */
function PackageCard({
  offer,
  isActive,
  onSelect,
}: {
  offer: PackageOffer;
  isActive: boolean;
  onSelect: () => void;
}) {
  const { t, language } = useTranslation();
  const { palette, isGlass } = useTheme();

  const price = parseMoney(offer.price);
  const highlighted = !!offer.popular;

  return (
    <View
      className={[
        'overflow-hidden rounded-[22px]',
        isGlass
          ? highlighted
            ? 'border-2 border-white/55 bg-white/[0.16]'
            : 'border-[0.5px] border-white/20 bg-white/[0.09]'
          : highlighted
            ? 'border-2 border-primary bg-ios-card'
            : 'border border-black/[0.05] bg-ios-card',
      ].join(' ')}
    >
      {(highlighted || isActive) && (
        <View
          className={[
            'flex-row items-center justify-between px-4 py-[7px]',
            isGlass ? 'bg-white/[0.14]' : 'bg-primary/10',
          ].join(' ')}
        >
          <Text
            className={[
              'text-[10.5px] font-bold uppercase tracking-[1.2px]',
              isGlass ? 'text-white' : 'text-primary',
            ].join(' ')}
          >
            {isActive ? t('wallet.currentPlan') : t('wallet.popular')}
          </Text>
          <InfinityIcon
            size={15}
            color={isGlass ? '#ffffff' : palette.primary}
            strokeWidth={2}
          />
        </View>
      )}

      <View className="p-4">
        <View className="flex-row items-start gap-3">
          <View className="min-w-0 flex-1">
            <Text
              numberOfLines={1}
              className={[
                'text-[17px] font-bold tracking-tight',
                isGlass ? 'text-white' : 'text-ios-label',
              ].join(' ')}
            >
              {offer.name}
            </Text>
            <View className="mt-[3px] flex-row items-baseline gap-[5px]">
              <Text
                className={[
                  'text-[24px] font-extrabold tracking-tighter',
                  isGlass ? 'text-primary-light' : 'text-primary',
                ].join(' ')}
              >
                {formatCurrency(price, language)}
              </Text>
              <Text
                className={[
                  'text-[12.5px] font-semibold',
                  isGlass ? 'text-white/50' : 'text-ios-secondary',
                ].join(' ')}
              >
                {t('wallet.perDuration', { count: offer.durationDays })}
              </Text>
            </View>
          </View>
          <View
            className={[
              'h-[38px] w-[38px] items-center justify-center rounded-[13px]',
              isGlass ? 'border-[0.5px] border-white/25 bg-white/15' : 'bg-primary/10',
            ].join(' ')}
          >
            <TicketIcon
              size={19}
              color={isGlass ? palette.primaryLight : palette.primary}
              strokeWidth={2}
            />
          </View>
        </View>

        <View className="mt-[14px] gap-[9px]">
          {offer.featureKeys.map((key) => (
            <View key={key} className="flex-row items-center gap-[9px]">
              <View
                className={[
                  'h-[18px] w-[18px] items-center justify-center rounded-full',
                  isGlass ? 'bg-white/20' : 'bg-primary/[0.12]',
                ].join(' ')}
              >
                <CheckIcon
                  size={11}
                  color={isGlass ? '#ffffff' : palette.primary}
                  strokeWidth={3}
                />
              </View>
              <Text
                numberOfLines={1}
                className={[
                  'min-w-0 flex-1 text-[13px]',
                  isGlass ? 'text-white/75' : 'text-ios-label',
                ].join(' ')}
              >
                {t(key)}
              </Text>
            </View>
          ))}
        </View>

        <Button
          title={isActive ? t('wallet.renew') : t('wallet.choosePackage')}
          variant={highlighted || isActive ? 'primary' : 'secondary'}
          size="md"
          className="mt-4"
          onPress={onSelect}
        />
      </View>
    </View>
  );
}
