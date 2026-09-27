import React from 'react';
import { RefreshControl, Text, View } from 'react-native';
import {
  formatCurrency,
  formatLongDate,
  formatSignedCurrency,
  greetingKey,
  useTranslation,
} from '../../../core/config/i18n';
import { IOS_COLORS, useTheme } from '../../../core/config/theme';
import { formatDuration } from '../../../shared/utils/format.util';
import type { HomeData } from '../libs/use-home-data';
import {
  Appear,
  Avatar,
  BellIcon,
  BikeIcon,
  CardIcon,
  CheckIcon,
  ChevronRightIcon,
  CollapsibleScreen,
  DocIcon,
  Group,
  GroupTitle,
  HeaderIconButton,
  ListRow,
  Metric,
  NfcIcon,
  PinIcon,
  PlusIcon,
  PressableScale,
  SectionTitle,
  Separator,
  StatusPill,
  TrendIcon,
  VerticalDivider,
  WarnIcon,
  ZoneBar,
} from '../../../shared/ui';
import type { HomeActions } from './home.types';
import { SessionReveal } from './SessionReveal';

// ============================================================
// Trang chủ bản chuẩn HIG: tiêu đề lớn co giãn, danh sách nhóm bo góc,
// nền xám hệ thống. Màu nhấn lấy từ theme đang chọn.
// ============================================================

export function HomeHIG({
  data,
  actions,
  isRefreshing,
  onRefresh,
  userName,
  unreadCount,
}: {
  data: HomeData;
  actions: HomeActions;
  isRefreshing: boolean;
  onRefresh: () => void;
  userName: string;
  roleLabel: string;
  unreadCount: number;
}) {
  const { t, language } = useTranslation();
  const { palette } = useTheme();

  const greeting = t(greetingKey());

  return (
    <CollapsibleScreen
      title={t('home.title')}
      eyebrow={formatLongDate(new Date(), language)}
      right={
        <>
          <HeaderIconButton count={unreadCount} onPress={actions.onOpenNotifications}>
            <BellIcon size={19} color={palette.primary} />
          </HeaderIconButton>
          <PressableScale onPress={actions.onOpenProfile} scaleTo={0.9}>
            <Avatar name={userName} size={34} />
          </PressableScale>
        </>
      }
      refreshControl={
        <RefreshControl
          refreshing={isRefreshing}
          onRefresh={onRefresh}
          tintColor={palette.primary}
        />
      }
    >
      <View className="px-4">
        {/* Ví + chỉ số nhanh */}
        <Appear index={0}>
          <Group>
            <View className="px-4 pb-[14px] pt-4">
              <View className="flex-row items-center justify-between">
                <Text
                  numberOfLines={1}
                  className="flex-1 text-[13px] font-medium tracking-tight text-ios-secondary"
                >
                  {t('home.wallet.labelWithName', { greeting, name: userName })}
                </Text>
                <PressableScale onPress={actions.onOpenWallet} scaleTo={0.94}>
                  <Text className="text-[12px] font-semibold text-primary">
                    {t('common.seeDetail')}
                  </Text>
                </PressableScale>
              </View>

              <Text className="mt-[6px] text-[38px] font-bold leading-[42px] tracking-tighter text-ios-label">
                {formatCurrency(data.walletBalance, language)}
              </Text>

              {data.walletChangeToday !== 0 && (
                <View className="mt-[6px] flex-row items-center gap-[5px]">
                  <TrendIcon size={13} color={IOS_COLORS.green} />
                  <Text className="text-[12.5px] font-medium text-ios-green">
                    {t('home.wallet.change', {
                      amount: formatSignedCurrency(data.walletChangeToday, language),
                    })}
                  </Text>
                </View>
              )}

              <View className="mt-[14px] flex-row gap-2">
                <PressableScale
                  grow
                  onPress={actions.onTopUp}
                  className="h-11 flex-row items-center justify-center gap-[6px] rounded-[13px] bg-primary"
                >
                  <PlusIcon size={15} color={palette.onPrimary} strokeWidth={2.5} />
                  <Text className="text-[14.5px] font-semibold tracking-tight text-on-primary">
                    {t('home.wallet.topUp')}
                  </Text>
                </PressableScale>
                <PressableScale
                  grow
                  onPress={actions.onBuyPackage}
                  className="h-11 flex-row items-center justify-center gap-[6px] rounded-[13px] bg-primary/10"
                >
                  <CardIcon size={15} color={palette.primary} strokeWidth={2.2} />
                  <Text className="text-[14.5px] font-semibold tracking-tight text-primary">
                    {t('home.wallet.buyPackage')}
                  </Text>
                </PressableScale>
              </View>
            </View>

            <Separator />

            <View className="flex-row px-2 py-[13px]">
              <Metric value={data.reputationPoint} label={t('home.metrics.reputation')} />
              <VerticalDivider className="my-1" />
              <Metric value={data.tripsThisMonth} label={t('home.metrics.trips')} />
              <VerticalDivider className="my-1" />
              <Metric
                value={data.reminders}
                label={t('home.metrics.reminders')}
                tone="warning"
              />
            </View>
          </Group>
        </Appear>

        {/* Phiên đỗ hiện tại */}
        <Appear index={1}>
          <SectionTitle
            title={t('home.session.title')}
            right={
              data.session ? <StatusPill label={t('home.session.parked')} /> : undefined
            }
          />
          <Group>
            <SessionReveal
              revealKey={data.session?.id ?? 'empty'}
              doorColor={palette.primary}
              seamColor={palette.onPrimary}
            >
            {data.session ? (
              <>
                <PressableScale
                  onPress={actions.onOpenSession}
                  scaleTo={0.99}
                  dimTo={0.8}
                  className="flex-row items-center gap-3 px-4 py-[14px]"
                >
                  <View className="h-[38px] w-[38px] items-center justify-center rounded-[11px] bg-primary/10">
                    <BikeIcon size={21} color={palette.primary} />
                  </View>
                  <View className="min-w-0 flex-1">
                    <Text className="text-[17px] font-semibold tracking-tight text-ios-label">
                      {data.session.plate}
                    </Text>
                    <Text numberOfLines={1} className="mt-[1px] text-[13px] text-ios-secondary">
                      {data.session.coveredByPackage
                        ? t('home.session.coveredByPackage')
                        : t('home.session.since', { time: data.session.checkInTime })}
                    </Text>
                  </View>
                  <ChevronRightIcon />
                </PressableScale>

                <Separator inset={66} />

                <View className="flex-row gap-[14px] px-4 py-[13px]">
                  <View className="flex-1">
                    <Text className="text-[12.5px] text-ios-secondary">
                      {t('home.session.checkIn')}
                    </Text>
                    <Text className="mt-[2px] text-[15px] font-semibold text-ios-label">
                      {data.session.checkInTime}
                    </Text>
                  </View>
                  <VerticalDivider />
                  <View className="flex-1">
                    <Text className="text-[12.5px] text-ios-secondary">
                      {t('home.session.duration')}
                    </Text>
                    <Text className="mt-[2px] text-[15px] font-semibold text-primary">
                      {formatDuration(data.session.durationMinutes, {
                        hour: t('common.hour'),
                        minute: t('common.minute'),
                      })}
                    </Text>
                  </View>
                  <VerticalDivider />
                  <View className="flex-1">
                    <Text className="text-[12.5px] text-ios-secondary">
                      {t('home.session.estimate')}
                    </Text>
                    <Text className="mt-[2px] text-[15px] font-semibold text-ios-label">
                      {data.session.coveredByPackage
                        ? t('home.session.free')
                        : formatCurrency(data.session.estimatedFee, language)}
                    </Text>
                  </View>
                </View>
              </>
            ) : (
              <ListRow
                title={t('home.session.empty')}
                subtitle={t('vehicles.addNew')}
                tint={palette.primary}
                icon={<PlusIcon size={17} color={palette.onPrimary} strokeWidth={2.4} />}
                onPress={actions.onOpenVehicles}
                last
              />
            )}
            </SessionReveal>
          </Group>
        </Appear>

        {/* Cần chú ý */}
        {(data.attention.violation || data.attention.packageDaysLeft !== null) && (
          <Appear index={2}>
            <GroupTitle>{t('home.attention.title')}</GroupTitle>
            <Group>
              {data.attention.violation && (
                <ListRow
                  tint={IOS_COLORS.orange}
                  icon={<WarnIcon size={17} color="#ffffff" strokeWidth={2.3} />}
                  title={t(data.attention.violation.titleKey)}
                  subtitle={t('home.attention.violationDesc', {
                    time: data.attention.violation.time,
                    points: data.attention.violation.points,
                  })}
                  onPress={actions.onOpenReputation}
                  last={data.attention.packageDaysLeft === null}
                />
              )}
              {data.attention.packageDaysLeft !== null && (
                <ListRow
                  tint={IOS_COLORS.blue}
                  icon={<CardIcon size={17} color="#ffffff" strokeWidth={2.3} />}
                  title={t('home.attention.packageTitle', {
                    days: data.attention.packageDaysLeft,
                  })}
                  subtitle={
                    data.attention.packageAutoRenew
                      ? t('home.attention.packageAutoRenewDesc')
                      : t('home.attention.packageDesc')
                  }
                  onPress={actions.onBuyPackage}
                  last
                />
              )}
            </Group>
          </Appear>
        )}

        {/* Tình trạng bãi xe */}
        {data.zones.length > 0 && (
        <Appear index={3}>
          <SectionTitle
            title={t('home.zones.title')}
            subtitle={t('home.zones.openCount', { count: data.zones.length })}
            right={
              <PressableScale onPress={actions.onOpenZones} scaleTo={0.94}>
                <Text className="text-[14px] font-semibold text-primary">
                  {t('common.seeAll')}
                </Text>
              </PressableScale>
            }
          />
          <Group>
            {data.zones.map((zone, index) => (
              <ZoneBar
                key={zone.id}
                name={zone.name}
                used={zone.used}
                total={zone.total}
                warm={zone.used / zone.total >= 0.8}
                last={index === data.zones.length - 1}
              />
            ))}
          </Group>
        </Appear>
        )}

        {/* Truy cập nhanh */}
        <Appear index={4}>
          <GroupTitle>{t('home.quickAccess.title')}</GroupTitle>
          <Group>
            <ListRow
              tint={palette.primary}
              icon={<NfcIcon size={17} color={palette.onPrimary} strokeWidth={2.2} />}
              title={t('home.quickAccess.nfc')}
              onPress={actions.onOpenNfc}
            />
            <ListRow
              tint={IOS_COLORS.indigo}
              icon={<CardIcon size={17} color="#ffffff" strokeWidth={2.2} />}
              title={t('home.quickAccess.rfid')}
              value={
                data.rfidCards === null
                  ? undefined
                  : t('home.quickAccess.rfidValue', { count: data.rfidCards })
              }
              onPress={actions.onOpenRfid}
            />
            <ListRow
              tint={IOS_COLORS.red}
              icon={<PinIcon size={17} color="#ffffff" strokeWidth={2.2} />}
              title={t('home.quickAccess.findCar')}
              onPress={actions.onFindCar}
            />
            <ListRow
              tint={IOS_COLORS.gray}
              icon={<DocIcon size={17} color="#ffffff" strokeWidth={2.2} />}
              title={t('home.quickAccess.complaint')}
              onPress={actions.onOpenReputation}
            />
            <ListRow
              tint={IOS_COLORS.green}
              icon={<CheckIcon size={17} color="#ffffff" strokeWidth={2.6} />}
              title={t('tabs.vehicles')}
              value={String(data.vehicles.length)}
              onPress={actions.onOpenVehicles}
              last
            />
          </Group>
        </Appear>
      </View>
    </CollapsibleScreen>
  );
}
