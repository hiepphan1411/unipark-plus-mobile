import React from 'react';
import { View } from 'react-native';
import { formatCurrency, useTranslation } from '../../../../core/config/i18n';
import { parseMoney } from '../../../../shared/services/parking.service';
import type { ServicePackage } from '../../../../shared/models/user.model';
import { AuthScaffold, Button, OfferCard, TextButton } from '../../../../shared/ui';

// ============================================================
// Bước 4: giới thiệu gói tháng và ví điện tử.
// Người dùng chọn quan tâm gói nào thì sau màn chào mừng sẽ được đưa
// thẳng tới tab Ví & Gói; bỏ qua thì vào trang chủ như bình thường.
// ============================================================

export function RegisterOfferStep({
  packages,
  isLoadingPackages,
  onChoose,
  onSkip,
  progress,
}: {
  packages: ServicePackage[];
  /** Danh mục gói còn đang tải (tải song song lúc khai báo xe ở bước 3). */
  isLoadingPackages: boolean;
  onChoose: () => void;
  onSkip: () => void;
  progress: { current: number; total: number; label?: string };
}) {
  const { t, language } = useTranslation();

  const monthlyPackage = packages[0];
  const packagePrice = monthlyPackage
    ? `${formatCurrency(parseMoney(monthlyPackage.price), language)} / ${monthlyPackage.durationDays} ${t('common.days')}`
    : t('auth.register.offer.packagePrice');

  return (
    <AuthScaffold
      progress={progress}
      heading={t('auth.register.offer.heading')}
      subtitle={t('auth.register.offer.subtitle')}
      footer={
        <TextButton
          title={t('auth.register.offer.skip')}
          tone="muted"
          onPress={onSkip}
          className="items-center"
        />
      }
    >
      <View className="gap-3">
        <OfferCard
          tag={t('wallet.popular')}
          title={monthlyPackage?.name ?? t('auth.register.offer.packageTitle')}
          price={packagePrice}
          isLoading={isLoadingPackages}
          description={t('auth.register.offer.packageDesc')}
          action={
            <Button
              title={t('auth.register.offer.buyPackage')}
              size="md"
              onPress={onChoose}
            />
          }
        />

        <OfferCard
          title={t('auth.register.offer.topUpTitle')}
          description={t('auth.register.offer.topUpDesc')}
          action={
            <Button
              title={t('auth.register.offer.topUp', {
                amount: formatCurrency(50000, language),
              })}
              variant="secondary"
              size="md"
              onPress={onChoose}
            />
          }
        />
      </View>
    </AuthScaffold>
  );
}
