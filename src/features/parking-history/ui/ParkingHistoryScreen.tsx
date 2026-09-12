import React from 'react';
import { ScrollView, Text, View } from 'react-native';
import { formatCurrency, formatShortDate, useTranslation } from '../../../core/config/i18n';
import { useTheme } from '../../../core/config/theme';
import type { MainTabScreenProps } from '../../../core/navigation/navigation.types';
import {
  Badge,
  BikeIcon,
  EmptyState,
  Group,
  LargeTitleHeader,
  ScreenContainer,
  Separator,
  ClockIcon,
} from '../../../shared/ui';
import { DEMO_HISTORY } from '../libs/history.demo';

// ============================================================
// Lịch sử gửi xe.
// Backend chưa có endpoint liệt kê phiên đỗ của một người dùng, nên màn này
// đang hiển thị dữ liệu mẫu - chỉ cần thay nguồn trong DEMO_HISTORY khi có API.
// ============================================================

export function ParkingHistoryScreen({}: MainTabScreenProps<'ParkingHistory'>) {
  const { t, language } = useTranslation();
  const { palette } = useTheme();

  const items = DEMO_HISTORY;

  return (
    <ScreenContainer>
      <ScrollView
        showsVerticalScrollIndicator={false}
        stickyHeaderIndices={[0]}
        contentContainerStyle={{ paddingBottom: 130 }}
      >
        <LargeTitleHeader title={t('history.title')} eyebrow={t('history.subtitle')} />

        <View className="px-4 pt-[6px]">
          {items.length === 0 ? (
            <EmptyState
              icon={<ClockIcon size={24} color={palette.primary} />}
              title={t('history.empty')}
              description={t('history.subtitle')}
            />
          ) : (
            items.map((item) => {
              const isActive = !item.checkOutAt;

              return (
                <View key={item.id} className="mb-3">
                  <Group>
                    <View className="flex-row items-center gap-3 px-4 py-[14px]">
                      <View className="h-[38px] w-[38px] items-center justify-center rounded-[9px] bg-primary/10">
                        <BikeIcon size={21} color={palette.primary} />
                      </View>
                      <View className="min-w-0 flex-1">
                        <Text className="text-[17px] font-semibold tracking-tight text-ios-label">
                          {item.plate}
                        </Text>
                        <Text className="mt-[1px] text-[13px] text-ios-secondary">
                          {formatShortDate(new Date(item.checkInAt), language)}
                        </Text>
                      </View>
                      <Badge
                        label={
                          isActive ? t('history.status.active') : t('history.status.completed')
                        }
                        tone={isActive ? 'success' : 'info'}
                      />
                    </View>

                    <Separator inset={66} />

                    <View className="gap-[6px] px-4 py-[13px]">
                      <View className="flex-row justify-between">
                        <Text className="text-[13px] text-ios-secondary">
                          {t('history.checkIn')}
                        </Text>
                        <Text className="text-[13px] font-medium text-ios-label">
                          {new Date(item.checkInAt).toLocaleTimeString(
                            language === 'vi' ? 'vi-VN' : 'en-US',
                            { hour: '2-digit', minute: '2-digit', hour12: false }
                          )}
                        </Text>
                      </View>
                      <View className="flex-row justify-between">
                        <Text className="text-[13px] text-ios-secondary">
                          {t('history.checkOut')}
                        </Text>
                        <Text className="text-[13px] font-medium text-ios-label">
                          {item.checkOutAt
                            ? new Date(item.checkOutAt).toLocaleTimeString(
                                language === 'vi' ? 'vi-VN' : 'en-US',
                                { hour: '2-digit', minute: '2-digit', hour12: false }
                              )
                            : t('history.stillParked')}
                        </Text>
                      </View>
                      <View className="flex-row justify-between">
                        <Text className="text-[13px] text-ios-secondary">
                          {t('history.fee')}
                        </Text>
                        <Text className="text-[13px] font-semibold text-primary">
                          {item.fee === null
                            ? t('history.pendingFee')
                            : item.isMonthlyPass
                              ? `${formatCurrency(0, language)} · ${t('wallet.packagesTitle')}`
                              : formatCurrency(item.fee, language)}
                        </Text>
                      </View>
                    </View>
                  </Group>
                </View>
              );
            })
          )}
        </View>
      </ScrollView>
    </ScreenContainer>
  );
}
