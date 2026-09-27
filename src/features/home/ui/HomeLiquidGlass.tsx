import React from 'react';
import { RefreshControl, Text, View } from 'react-native';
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
  Appear,
  Avatar,
  BellIcon,
  BikeIcon,
  CardIcon,
  CheckCircleIcon,
  ChevronRightIcon,
  CollapsibleScreen,
  DocIcon,
  GlassAlertCard,
  GlassButton,
  GlassCard,
  GlassSectionHeader,
  GlassShortcut,
  GlassStat,
  HeaderIconButton,
  HistoryIcon,
  NfcIcon,
  PinIcon,
  PlusIcon,
  PressableScale,
  ShieldIcon,
  StatusPill,
  TrendIcon,
  WalletIcon,
  WarnIcon,
  ZoneBar,
} from '../../../shared/ui';
import type { HomeActions } from './home.types';
import { SessionReveal } from './SessionReveal';

// ============================================================
// Trang chủ bản Liquid Glass: nền tối có quầng sáng, thẻ kính mờ.
// Cùng dữ liệu, cùng bộ hành động và cùng header co giãn với bản HIG.
// ============================================================

export function HomeLiquidGlass({
  data,
  actions,
  isRefreshing,
  onRefresh,
  userName,
  roleLabel,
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
            <BellIcon size={19} color="#ffffff" />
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
          tintColor="#ffffff"
        />
      }
    >
      <View className="gap-[14px] px-5">
        {/* Ví điện tử */}
        <Appear index={0}>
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
                <PressableScale
                  grow
                  onPress={actions.onTopUp}
                  className="h-[46px] flex-row items-center justify-center gap-2 rounded-[23px] bg-white"
                >
                  <PlusIcon size={16} color={palette.glassDeep} />
                  <Text className="text-[14.5px] font-bold tracking-tight text-glass-deep">
                    {t('home.wallet.topUp')}
                  </Text>
                </PressableScale>
                <GlassButton className="h-[46px] w-[46px]" onPress={actions.onOpenSession}>
                  <HistoryIcon size={19} color="#ffffff" />
                </GlassButton>
                <GlassButton className="h-[46px] w-[46px]" onPress={actions.onBuyPackage}>
                  <CardIcon size={19} color="#ffffff" />
                </GlassButton>
              </View>
            </View>
          </GlassCard>
        </Appear>

        {/* Chỉ số nhanh */}
        <Appear index={1}>
          <GlassCard className="rounded-[24px]" intensity={22}>
            <View className="flex-row items-stretch px-[2px] py-[4px]">
              <GlassStat value={data.reputationPoint} label={t('home.metrics.reputation')} />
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
        </Appear>

        {/* Phiên đỗ hiện tại */}
        <Appear index={2}>
          <GlassSectionHeader
            title={t('home.session.title')}
            subtitle={t('home.session.realtime')}
            right={
              data.session ? <StatusPill label={t('home.session.parked')} onDark /> : undefined
            }
          />

          <GlassCard intensity={26} className="mt-[10px]">
            <SessionReveal
              revealKey={data.session?.id ?? 'empty'}
              doorColor={palette.primary}
              seamColor={palette.primaryLight}
            >
            {data.session ? (
              <View className="p-4">
                <View className="flex-row items-center justify-between">
                  <View className="flex-row items-center gap-[9px]">
                    <BikeIcon size={22} color={palette.primaryLight} />
                    <Text className="text-[19px] font-bold tracking-wide text-white">
                      {data.session.plate}
                    </Text>
                  </View>
                  {data.session.coveredByPackage && (
                    <View className="rounded-[9px] bg-white/[0.14] px-[9px] py-1">
                      <Text className="text-[11px] font-bold text-white/75">
                        {t('home.session.packageBadge')}
                      </Text>
                    </View>
                  )}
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
                  <View className="w-[0.5px] bg-white/20" />
                  <View className="flex-1">
                    <Text className="text-[11.5px] font-semibold text-white/60">
                      {t('home.session.estimate')}
                    </Text>
                    <Text className="mt-[3px] text-[15px] font-bold text-white">
                      {data.session.coveredByPackage
                        ? t('home.session.free')
                        : formatCurrency(data.session.estimatedFee, language)}
                    </Text>
                  </View>
                </View>

                {/* BE chưa ghi nhận ô đỗ trong phiên - chỉ hiện khi có dữ liệu */}
                {data.session.slot && (
                  <View className="mt-[13px] flex-row items-center gap-[9px] rounded-[16px] border-[0.5px] border-white/20 bg-white/[0.12] px-3 py-[11px]">
                    <CheckCircleIcon size={18} color={palette.primaryLight} />
                    <Text className="flex-1 text-[13px] font-semibold text-white/90">
                      {t('home.session.correctSlot', {
                        slot: data.session.slot,
                        zone: data.session.zone ?? '',
                      })}
                    </Text>
                  </View>
                )}
              </View>
            ) : (
              <PressableScale
                onPress={actions.onOpenVehicles}
                scaleTo={0.985}
                className="flex-row items-center gap-3 p-4"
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
              </PressableScale>
            )}
            </SessionReveal>
          </GlassCard>
        </Appear>

        {/* Nhắc nhở vi phạm - chỉ khi có vi phạm gần đây */}
        {data.attention.violation && (
        <Appear index={3}>
          <GlassAlertCard onPress={actions.onOpenReputation}>
            <View className="flex-row items-center gap-3 p-[14px]">
              <View className="h-[42px] w-[42px] items-center justify-center rounded-[14px] border-[0.5px] border-white/30 bg-white/[0.18]">
                <WarnIcon size={21} color="#ffd479" />
              </View>
              <View className="min-w-0 flex-1">
                <Text className="text-[14.5px] font-bold tracking-tight text-white">
                  {t(data.attention.violation.titleKey)}
                </Text>
                <Text className="mt-[2px] text-[12px] text-white/70">
                  {t('home.attention.violationDesc', {
                    time: data.attention.violation.time,
                    points: data.attention.violation.points,
                  })}
                </Text>
              </View>
              <ChevronRightIcon size={14} color="rgba(255,255,255,0.6)" />
            </View>
          </GlassAlertCard>
        </Appear>
        )}

        {/* Hai ô tóm tắt */}
        <Appear index={4}>
          <View className="flex-row gap-3">
            <PressableScale grow onPress={actions.onOpenWallet} scaleTo={0.96}>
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
            </PressableScale>

            <PressableScale grow onPress={actions.onOpenReputation} scaleTo={0.96}>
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
            </PressableScale>
          </View>
        </Appear>

        {/* Tình trạng bãi xe - chưa có API sức chứa cho người dùng thì ẩn */}
        {data.zones.length > 0 && (
        <Appear index={5}>
          <GlassSectionHeader
            title={t('home.zones.title')}
            subtitle={t('home.zones.openCount', { count: data.zones.length })}
            right={
              <PressableScale onPress={actions.onOpenZones} scaleTo={0.94}>
                <Text className="text-[12.5px] font-bold text-primary-light">
                  {t('common.seeAll')}
                </Text>
              </PressableScale>
            }
          />
          <GlassCard className="mt-[10px] rounded-[26px]" intensity={22}>
            <View className="gap-[14px] p-4">
              {data.zones.map((zone) => (
                <ZoneBar
                  key={zone.id}
                  name={zone.name}
                  used={zone.used}
                  total={zone.total}
                  warm={zone.used / zone.total >= 0.8}
                  bare
                />
              ))}
            </View>
          </GlassCard>
        </Appear>
        )}

        {/* Truy cập nhanh */}
        <Appear index={6}>
          <Text className="mt-2 px-1 text-[17px] font-bold tracking-tight text-white">
            {t('home.quickAccess.title')}
          </Text>
          <View className="mt-[10px] flex-row gap-[10px]">
            <GlassShortcut
              icon={<NfcIcon size={22} color={palette.primaryLight} strokeWidth={2} />}
              label={t('home.quickAccess.nfcShort')}
              onPress={actions.onOpenNfc}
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
        </Appear>
      </View>
    </CollapsibleScreen>
  );
}
