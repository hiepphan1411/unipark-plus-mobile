import React from 'react';
import { Pressable, RefreshControl, ScrollView, Text, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { BlurView } from '../../../shared/ui';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  formatCurrency,
  formatLongDate,
  formatSignedCurrency,
  greetingKey,
  useTranslation,
} from '../../../core/config/i18n';
import { useTheme } from '../../../core/config/theme';
import { formatDuration } from '../../../shared/utils/format.util';
import type { HomeData } from '../libs/use-home-data';
import {
  Avatar,
  BikeIcon,
  CardIcon,
  CheckCircleIcon,
  ChevronRightIcon,
  DocIcon,
  GlassAlertCard,
  GlassBackground,
  GlassButton,
  GlassCard,
  GlassSectionHeader,
  GlassShortcut,
  GlassStat,
  HistoryIcon,
  PinIcon,
  PlusIcon,
  QrIcon,
  ShieldIcon,
  StatusPill,
  TrendIcon,
  WalletIcon,
  WarnIcon,
  ZoneBar,
} from '../../../shared/ui';
import type { HomeActions } from './home.types';

// ============================================================
// Trang chủ bản Liquid Glass: nền tối có quầng sáng, thẻ kính mờ.
// Cùng dữ liệu và cùng bộ hành động với bản HIG.
// ============================================================

export function HomeLiquidGlass({
  data,
  actions,
  isRefreshing,
  onRefresh,
  userName,
  roleLabel,
}: {
  data: HomeData;
  actions: HomeActions;
  isRefreshing: boolean;
  onRefresh: () => void;
  userName: string;
  roleLabel: string;
}) {
  const { t, language } = useTranslation();
  const { palette } = useTheme();
  const insets = useSafeAreaInsets();

  const greeting = t(greetingKey());

  return (
    <View className="flex-1 bg-glass-deep">
      <StatusBar style="light" />
      <GlassBackground />

      <ScrollView
        showsVerticalScrollIndicator={false}
        stickyHeaderIndices={[0]}
        contentContainerStyle={{ paddingBottom: 132 }}
        refreshControl={
          <RefreshControl
            refreshing={isRefreshing}
            onRefresh={onRefresh}
            tintColor="#ffffff"
          />
        }
      >
        <BlurView
          intensity={24}
          tint="dark"
          style={{ paddingTop: insets.top + 10 }}
          className="z-30 px-[22px] pb-[14px]"
        >
          <View className="flex-row items-start gap-3">
            <View className="min-w-0 flex-1">
              <Text className="text-[12.5px] font-semibold tracking-wide text-white/60">
                {formatLongDate(new Date(), language)}
              </Text>
              <Text className="mt-[3px] text-[29px] font-extrabold leading-[33px] tracking-tighter text-white">
                {t('home.title')}
              </Text>
            </View>
            <Pressable onPress={actions.onOpenSettings} className="mt-[6px] active:opacity-70">
              <Avatar name={userName} size={44} onDark />
              <View className="absolute right-0 top-0 h-[11px] w-[11px] rounded-full border-2 border-glass-deep bg-ios-red" />
            </Pressable>
          </View>
        </BlurView>

        <View className="gap-[14px] px-5 pt-[6px]">
          {/* Ví điện tử */}
          <GlassCard className="rounded-[30px]" intensity={32}>
            <View className="p-5">
              <View className="flex-row items-start gap-3">
                <View className="min-w-0 flex-1">
                  <Text className="text-[14px] font-semibold tracking-tight text-white/70">
                    {greeting},
                  </Text>
                  <Text
                    numberOfLines={1}
                    className="mt-[2px] text-[24px] font-extrabold leading-[28px] tracking-tighter text-white"
                  >
                    {userName}
                  </Text>
                </View>
                <View className="mt-[3px] rounded-[11px] border-[0.5px] border-white/35 bg-white/[0.18] px-[10px] py-[5px]">
                  <Text className="text-[10.5px] font-bold uppercase tracking-[1.2px] text-white">
                    {roleLabel}
                  </Text>
                </View>
              </View>

              <View className="my-4 h-[0.5px] bg-white/25" />

              <View className="flex-row items-end gap-[10px]">
                <View className="min-w-0 flex-1">
                  <Text className="text-[10.5px] font-bold uppercase tracking-[1.4px] text-white/60">
                    {t('home.wallet.label')}
                  </Text>
                  <Text className="mt-[3px] text-[34px] font-extrabold tracking-tighter text-white">
                    {formatCurrency(data.walletBalance, language)}
                  </Text>
                </View>
                {data.walletChangeToday !== 0 && (
                  <View className="flex-row items-center gap-[5px] pb-[7px]">
                    <TrendIcon size={14} color={palette.primaryLight} />
                    <Text className="text-[12px] font-bold text-primary-light">
                      {formatSignedCurrency(data.walletChangeToday, language)}
                    </Text>
                  </View>
                )}
              </View>

              <View className="mt-[18px] flex-row items-center gap-[10px]">
                <Pressable
                  onPress={actions.onTopUp}
                  className="h-[46px] flex-1 flex-row items-center justify-center gap-2 rounded-[23px] bg-white active:opacity-90"
                >
                  <PlusIcon size={16} color={palette.glassDeep} />
                  <Text className="text-[14.5px] font-bold tracking-tight text-glass-deep">
                    {t('home.wallet.topUp')}
                  </Text>
                </Pressable>
                <GlassButton className="h-[46px] w-[46px]" onPress={actions.onOpenSession}>
                  <HistoryIcon size={19} color="#ffffff" />
                </GlassButton>
                <GlassButton className="h-[46px] w-[46px]" onPress={actions.onBuyPackage}>
                  <CardIcon size={19} color="#ffffff" />
                </GlassButton>
              </View>
            </View>
          </GlassCard>

          {/* Chỉ số nhanh */}
          <GlassCard className="rounded-[24px]" intensity={22}>
            <View className="flex-row items-stretch px-[2px] py-[4px]">
              <GlassStat
                value={data.reputationPoint}
                label={t('home.metrics.reputation')}
              />
              <View className="my-[10px] w-[0.5px] bg-white/20" />
              <GlassStat value={data.tripsThisMonth} label={t('home.metrics.trips')} />
              <View className="my-[10px] w-[0.5px] bg-white/20" />
              <GlassStat
                value={data.reminders}
                label={t('home.metrics.reminders')}
                tone="warning"
              />
            </View>
          </GlassCard>

          <GlassSectionHeader
            title={t('home.session.title')}
            subtitle={t('home.session.realtime')}
            right={
              data.session ? (
                <StatusPill label={t('home.session.parked')} onDark />
              ) : undefined
            }
          />

          {/* Phiên đỗ hiện tại */}
          <GlassCard intensity={26}>
            {data.session ? (
              <View className="p-4">
                <View className="flex-row items-center justify-between">
                  <View className="flex-row items-center gap-[9px]">
                    <BikeIcon size={22} color={palette.primaryLight} />
                    <Text className="text-[19px] font-bold tracking-wide text-white">
                      {data.session.plate}
                    </Text>
                  </View>
                  <View className="rounded-[9px] bg-white/[0.14] px-[9px] py-1">
                    <Text className="text-[11px] font-bold text-white/75">
                      {data.session.gate}
                    </Text>
                  </View>
                </View>

                <View className="my-[14px] h-[0.5px] bg-white/20" />

                <View className="flex-row gap-[14px]">
                  <View className="flex-1">
                    <Text className="text-[11.5px] font-semibold text-white/60">
                      {t('home.session.checkIn')}
                    </Text>
                    <Text className="mt-[3px] text-[15px] font-bold text-white">
                      {data.session.checkInTime}
                    </Text>
                  </View>
                  <View className="w-[0.5px] bg-white/20" />
                  <View className="flex-1">
                    <Text className="text-[11.5px] font-semibold text-white/60">
                      {t('home.session.duration')}
                    </Text>
                    <Text className="mt-[3px] text-[15px] font-bold text-primary-light">
                      {formatDuration(data.session.durationMinutes, {
                        hour: t('common.hour'),
                        minute: t('common.minute'),
                      })}
                    </Text>
                  </View>
                </View>

                <View className="mt-[13px] flex-row items-center gap-[9px] rounded-[15px] border-[0.5px] border-white/20 bg-white/[0.12] px-3 py-[11px]">
                  <CheckCircleIcon size={18} color={palette.primaryLight} />
                  <Text className="flex-1 text-[13px] font-semibold text-white/90">
                    {t('home.session.correctSlot', {
                      slot: data.session.slot,
                      zone: data.session.zone,
                    })}
                  </Text>
                </View>
              </View>
            ) : (
              <Pressable
                onPress={actions.onOpenVehicles}
                className="flex-row items-center gap-3 p-4 active:opacity-80"
              >
                <View className="h-[42px] w-[42px] items-center justify-center rounded-[14px] border-[0.5px] border-white/30 bg-white/[0.18]">
                  <PlusIcon size={20} color="#ffffff" />
                </View>
                <View className="min-w-0 flex-1">
                  <Text className="text-[14.5px] font-bold tracking-tight text-white">
                    {t('home.session.empty')}
                  </Text>
                  <Text className="mt-[2px] text-[12px] text-white/70">
                    {t('vehicles.addNew')}
                  </Text>
                </View>
                <ChevronRightIcon size={14} color="rgba(255,255,255,0.6)" />
              </Pressable>
            )}
          </GlassCard>

          {/* Nhắc nhở vi phạm */}
          <GlassAlertCard onPress={actions.onOpenReputation}>
            <View className="flex-row items-center gap-3 p-[14px]">
              <View className="h-[42px] w-[42px] items-center justify-center rounded-[14px] border-[0.5px] border-white/30 bg-white/[0.18]">
                <WarnIcon size={21} color="#ffd479" />
              </View>
              <View className="min-w-0 flex-1">
                <Text className="text-[14.5px] font-bold tracking-tight text-white">
                  {t('home.attention.violationTitle', {
                    level: data.attention.violationLevel,
                  })}
                </Text>
                <Text className="mt-[2px] text-[12px] text-white/70">
                  {t('home.attention.violationDesc', {
                    time: data.attention.violationTime,
                    points: data.attention.violationPoints,
                  })}
                </Text>
              </View>
              <ChevronRightIcon size={14} color="rgba(255,255,255,0.6)" />
            </View>
          </GlassAlertCard>

          {/* Hai ô tóm tắt */}
          <View className="flex-row gap-3">
            <Pressable className="flex-1" onPress={actions.onOpenWallet}>
              <GlassCard className="rounded-[24px]" intensity={22}>
                <View className="p-[15px]">
                  <View className="flex-row items-center gap-[7px]">
                    <WalletIcon size={17} color={palette.primaryLight} strokeWidth={1.9} />
                    <Text className="text-[12.5px] font-bold text-white/75">
                      {t('tabs.wallet')}
                    </Text>
                  </View>
                  <Text
                    numberOfLines={1}
                    className="mt-2 text-[19px] font-extrabold tracking-tight text-white"
                  >
                    {formatCurrency(data.walletBalance, language)}
                  </Text>
                  <Text className="mt-[5px] text-[11.5px] font-bold text-primary-light">
                    {t('home.wallet.topUp')} →
                  </Text>
                </View>
              </GlassCard>
            </Pressable>

            <Pressable className="flex-1" onPress={actions.onOpenReputation}>
              <GlassCard className="rounded-[24px]" intensity={22}>
                <View className="p-[15px]">
                  <View className="flex-row items-center gap-[7px]">
                    <ShieldIcon size={17} color={palette.primaryLight} strokeWidth={1.9} />
                    <Text className="text-[12.5px] font-bold text-white/75">
                      {t('reputation.title')}
                    </Text>
                  </View>
                  <Text className="mt-2 text-[19px] font-extrabold tracking-tight text-white">
                    {data.reputationPoint}
                    <Text className="text-[13px] font-semibold text-white/60"> / 100</Text>
                  </Text>
                  <Text className="mt-[5px] text-[11.5px] font-bold text-primary-light">
                    {t('reputation.logsTitle')} →
                  </Text>
                </View>
              </GlassCard>
            </Pressable>
          </View>

          {/* Tình trạng bãi xe */}
          <GlassSectionHeader
            title={t('home.zones.title')}
            subtitle={t('home.zones.openCount', { count: data.zones.length })}
            right={
              <Pressable onPress={actions.onOpenZones} className="active:opacity-70">
                <Text className="text-[12.5px] font-bold text-primary-light">
                  {t('common.seeAll')}
                </Text>
              </Pressable>
            }
          />
          <GlassCard className="rounded-[26px]" intensity={22}>
            <View className="gap-[14px] p-4">
              {data.zones.map((zone) => (
                <ZoneBar
                  key={zone.id}
                  name={zone.name}
                  used={zone.used}
                  total={zone.total}
                  warm={zone.used / zone.total >= 0.8}
                  onDark
                />
              ))}
            </View>
          </GlassCard>

          {/* Truy cập nhanh */}
          <Text className="mt-2 px-1 text-[17px] font-bold tracking-tight text-white">
            {t('home.quickAccess.title')}
          </Text>
          <View className="flex-row gap-[10px]">
            <GlassShortcut
              icon={<QrIcon size={22} color={palette.primaryLight} strokeWidth={1.9} />}
              label={t('home.quickAccess.qrShort')}
              onPress={actions.onOpenQr}
            />
            <GlassShortcut
              icon={<CardIcon size={22} color={palette.primaryLight} strokeWidth={1.9} />}
              label={t('home.quickAccess.rfidShort')}
              onPress={actions.onOpenRfid}
            />
            <GlassShortcut
              icon={<PinIcon size={22} color={palette.primaryLight} strokeWidth={1.9} />}
              label={t('home.quickAccess.findCarShort')}
              onPress={actions.onFindCar}
            />
            <GlassShortcut
              icon={<DocIcon size={22} color={palette.primaryLight} strokeWidth={1.9} />}
              label={t('home.quickAccess.complaintShort')}
              onPress={actions.onOpenReputation}
            />
          </View>
        </View>
      </ScrollView>
    </View>
  );
}
