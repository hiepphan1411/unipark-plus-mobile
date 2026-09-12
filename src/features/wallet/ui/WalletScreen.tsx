import React, { useCallback, useEffect, useState } from 'react';
import { Alert, Image, Pressable, RefreshControl, ScrollView, Text, View } from 'react-native';
import { formatCurrency, useTranslation } from '../../../core/config/i18n';
import { useTheme } from '../../../core/config/theme';
import type { MainTabScreenProps } from '../../../core/navigation/navigation.types';
import {
  parseMoney,
  paymentService,
  TOPUP_QUICK_AMOUNTS,
} from '../../../shared/services/parking.service';
import { useAuthStore } from '../../../shared/store/auth.store';
import { getApiErrorMessage } from '../../../shared/utils/api-error.util';
import type { ServicePackage, TopupResult } from '../../../shared/models/user.model';
import { DEMO_WALLET_BALANCE } from '../../home/libs/home.demo';
import {
  Button,
  CardIcon,
  Group,
  GroupTitle,
  LargeTitleHeader,
  ListRow,
  ScreenContainer,
  Separator,
  Sheet,
} from '../../../shared/ui';

// ============================================================
// Ví & Gói: số dư, nạp nhanh bằng mã VietQR và danh mục gói tháng.
// ============================================================

export function WalletScreen({}: MainTabScreenProps<'Wallet'>) {
  const { t, language } = useTranslation();
  const { palette } = useTheme();
  const isBypassMode = useAuthStore((s) => s.isBypassMode);

  const [balance, setBalance] = useState(DEMO_WALLET_BALANCE);
  const [packages, setPackages] = useState<ServicePackage[]>([]);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [topup, setTopup] = useState<TopupResult | null>(null);
  const [isCreatingTopup, setIsCreatingTopup] = useState(false);

  const load = useCallback(async () => {
    if (isBypassMode) {
      return;
    }
    const [wallet, packageList] = await Promise.all([
      paymentService.getWallet().catch(() => null),
      paymentService.listPackages().catch(() => null),
    ]);
    if (wallet) {
      setBalance(parseMoney(wallet.balance));
    }
    if (packageList) {
      setPackages(packageList);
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

  const handleTopUp = async (amount: number) => {
    if (isBypassMode) {
      Alert.alert(t('common.notice'), t('settings.system.bypassDesc'));
      return;
    }

    setIsCreatingTopup(true);
    try {
      setTopup(await paymentService.createTopup(amount));
    } catch (err) {
      Alert.alert(t('common.error'), getApiErrorMessage(err, language));
    } finally {
      setIsCreatingTopup(false);
    }
  };

  const handleBuyPackage = (servicePackage: ServicePackage) => {
    Alert.alert(
      servicePackage.name,
      formatCurrency(parseMoney(servicePackage.price), language),
      [
        { text: t('common.cancel'), style: 'cancel' },
        {
          text: t('wallet.buyPackage'),
          onPress: async () => {
            try {
              await paymentService.purchasePackage(servicePackage.id);
              await load();
              Alert.alert(t('common.success'), t('wallet.buySuccess'));
            } catch (err) {
              Alert.alert(t('common.error'), getApiErrorMessage(err, language));
            }
          },
        },
      ]
    );
  };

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
        <LargeTitleHeader title={t('wallet.title')} eyebrow={t('wallet.subtitle')} />

        <View className="px-4 pt-[6px]">
          <Group>
            <View className="px-4 pb-4 pt-4">
              <Text className="text-[13px] font-medium tracking-tight text-ios-secondary">
                {t('wallet.balanceLabel')}
              </Text>
              <Text className="mt-[6px] text-[38px] font-bold leading-[42px] tracking-tighter text-ios-label">
                {formatCurrency(balance, language)}
              </Text>
              <Text className="mt-[6px] text-[12.5px] leading-[17px] text-ios-secondary">
                {t('wallet.balanceHint')}
              </Text>
            </View>

            <Separator />

            <View className="px-4 py-[14px]">
              <Text className="mb-[10px] text-[12.5px] font-semibold uppercase tracking-tight text-ios-secondary">
                {t('wallet.quickTopUp')}
              </Text>
              <View className="flex-row gap-2">
                {TOPUP_QUICK_AMOUNTS.map((amount) => (
                  <Pressable
                    key={amount}
                    onPress={() => handleTopUp(amount)}
                    disabled={isCreatingTopup}
                    className="h-10 flex-1 items-center justify-center rounded-[11px] bg-primary/10 active:bg-primary/20"
                  >
                    <Text className="text-[13.5px] font-bold tracking-tight text-primary">
                      +{amount / 1000}k
                    </Text>
                  </Pressable>
                ))}
              </View>
            </View>
          </Group>

          <GroupTitle>{t('wallet.packagesTitle')}</GroupTitle>
          <Group>
            {packages.length === 0 ? (
              <ListRow
                tint={palette.primary}
                icon={<CardIcon size={17} color={palette.onPrimary} strokeWidth={2.2} />}
                title={t('wallet.packageName')}
                subtitle={t('wallet.packageDesc')}
                value={t('wallet.packagePrice')}
                showChevron={false}
                last
              />
            ) : (
              packages.map((servicePackage, index) => (
                <ListRow
                  key={servicePackage.id}
                  tint={palette.primary}
                  icon={<CardIcon size={17} color={palette.onPrimary} strokeWidth={2.2} />}
                  title={servicePackage.name}
                  subtitle={`${servicePackage.durationDays} ${t('common.days')}`}
                  value={formatCurrency(parseMoney(servicePackage.price), language)}
                  onPress={() => handleBuyPackage(servicePackage)}
                  last={index === packages.length - 1}
                />
              ))
            )}
          </Group>

          <Text className="mt-3 px-1 text-[12.5px] leading-[18px] text-ios-secondary">
            {t('wallet.packageDesc')}
          </Text>
        </View>
      </ScrollView>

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
            <View className="rounded-[16px] bg-ios-card p-4">
              <Image
                source={{ uri: topup.qrCode }}
                style={{ width: 220, height: 220 }}
                resizeMode="contain"
              />
            </View>

            <View className="mt-4 w-full">
              <Group>
                <ListRow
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
    </ScreenContainer>
  );
}
