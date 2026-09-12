import React from "react";
import {
  Pressable,
  RefreshControl,
  ScrollView,
  Text,
  View,
} from "react-native";
import { StatusBar } from "expo-status-bar";
import {
  formatCurrency,
  formatLongDate,
  formatSignedCurrency,
  greetingKey,
  useTranslation,
} from "../../../core/config/i18n";
import { IOS_COLORS, useTheme } from "../../../core/config/theme";
import { formatDuration } from "../../../shared/utils/format.util";
import type { HomeData } from "../libs/use-home-data";
import {
  Avatar,
  BellIcon,
  BikeIcon,
  CardIcon,
  CheckIcon,
  ChevronRightIcon,
  DocIcon,
  Group,
  GroupTitle,
  HeaderIconButton,
  LargeTitleHeader,
  ListRow,
  Metric,
  PinIcon,
  PlusIcon,
  QrIcon,
  ScreenContainer,
  SectionTitle,
  Separator,
  StatusPill,
  TrendIcon,
  VerticalDivider,
  WarnIcon,
  ZoneBar,
} from "../../../shared/ui";
import type { HomeActions } from "./home.types";

// ============================================================
// Trang chủ bản chuẩn HIG: tiêu đề lớn, danh sách nhóm bo góc,
// nền xám hệ thống. Màu nhấn lấy từ theme đang chọn.
// ============================================================

export function HomeHIG({
  data,
  actions,
  isRefreshing,
  onRefresh,
  userName,
}: {
  data: HomeData;
  actions: HomeActions;
  isRefreshing: boolean;
  onRefresh: () => void;
  userName: string;
}) {
  const { t, language } = useTranslation();
  const { palette } = useTheme();

  const greeting = t(greetingKey());

  return (
    <ScreenContainer>
      <StatusBar style="dark" />

      <ScrollView
        showsVerticalScrollIndicator={false}
        stickyHeaderIndices={[0]}
        contentContainerStyle={{ paddingBottom: 130 }}
        refreshControl={
          <RefreshControl
            refreshing={isRefreshing}
            onRefresh={onRefresh}
            tintColor={palette.primary}
          />
        }
      >
        <LargeTitleHeader
          title={t("home.title")}
          eyebrow={formatLongDate(new Date(), language)}
          right={
            <>
              <HeaderIconButton badge onPress={actions.onOpenNotifications}>
                <BellIcon size={21} color={palette.primary} />
              </HeaderIconButton>
              <Pressable
                onPress={actions.onOpenSettings}
                className="active:opacity-60"
              >
                <Avatar name={userName} size={30} />
              </Pressable>
            </>
          }
        />

        <View className="px-4 pt-[6px]">
          {/* Ví + chỉ số nhanh */}
          <Group>
            <View className="px-4 pb-[14px] pt-4">
              <View className="flex-row items-center justify-between">
                <Text
                  numberOfLines={1}
                  className="flex-1 text-[13px] font-medium tracking-tight text-ios-secondary"
                >
                  {t("home.wallet.labelWithName", { greeting, name: userName })}
                </Text>
                <Pressable
                  onPress={actions.onOpenWallet}
                  className="active:opacity-60"
                >
                  <Text className="text-[12px] font-semibold text-primary">
                    {t("common.seeDetail")}
                  </Text>
                </Pressable>
              </View>

              <Text className="mt-[6px] text-[38px] font-bold leading-[42px] tracking-tighter text-ios-label">
                {formatCurrency(data.walletBalance, language)}
              </Text>

              {data.walletChangeToday !== 0 && (
                <View className="mt-[6px] flex-row items-center gap-[5px]">
                  <TrendIcon size={13} color={IOS_COLORS.green} />
                  <Text className="text-[12.5px] font-medium text-ios-green">
                    {t("home.wallet.change", {
                      amount: formatSignedCurrency(
                        data.walletChangeToday,
                        language,
                      ),
                    })}
                  </Text>
                </View>
              )}

              <View className="mt-[14px] flex-row gap-2">
                <Pressable
                  onPress={actions.onTopUp}
                  className="h-11 flex-1 flex-row items-center justify-center gap-[6px] rounded-[11px] bg-primary active:opacity-85"
                >
                  <PlusIcon
                    size={15}
                    color={palette.onPrimary}
                    strokeWidth={2.5}
                  />
                  <Text className="text-[14.5px] font-semibold tracking-tight text-on-primary">
                    {t("home.wallet.topUp")}
                  </Text>
                </Pressable>
                <Pressable
                  onPress={actions.onBuyPackage}
                  className="h-11 flex-1 flex-row items-center justify-center gap-[6px] rounded-[11px] bg-primary/10 active:opacity-70"
                >
                  <CardIcon
                    size={15}
                    color={palette.primary}
                    strokeWidth={2.2}
                  />
                  <Text className="text-[14.5px] font-semibold tracking-tight text-primary">
                    {t("home.wallet.buyPackage")}
                  </Text>
                </Pressable>
              </View>
            </View>

            <Separator />

            <View className="flex-row px-2 py-3">
              <Metric
                value={data.reputationPoint}
                label={t("home.metrics.reputation")}
              />
              <VerticalDivider className="my-1" />
              <Metric
                value={data.tripsThisMonth}
                label={t("home.metrics.trips")}
              />
              <VerticalDivider className="my-1" />
              <Metric
                value={data.reminders}
                label={t("home.metrics.reminders")}
                tone="warning"
              />
            </View>
          </Group>

          {/* Phiên đỗ hiện tại */}
          <SectionTitle
            title={t("home.session.title")}
            right={
              data.session ? (
                <StatusPill label={t("home.session.parked")} />
              ) : undefined
            }
          />
          <Group>
            {data.session ? (
              <>
                <Pressable
                  onPress={actions.onOpenSession}
                  className="flex-row items-center gap-3 px-4 py-[14px] active:bg-black/[0.04]"
                >
                  <View className="h-[38px] w-[38px] items-center justify-center rounded-[9px] bg-primary/10">
                    <BikeIcon size={21} color={palette.primary} />
                  </View>
                  <View className="min-w-0 flex-1">
                    <Text className="text-[17px] font-semibold tracking-tight text-ios-label">
                      {data.session.plate}
                    </Text>
                    <Text className="mt-[1px] text-[13px] text-ios-secondary">
                      {t("home.session.slot", {
                        slot: data.session.slot,
                        zone: data.session.zone,
                        gate: data.session.gate,
                      })}
                    </Text>
                  </View>
                  <ChevronRightIcon />
                </Pressable>

                <Separator inset={66} />

                <View className="flex-row gap-[14px] px-4 py-[13px]">
                  <View className="flex-1">
                    <Text className="text-[12.5px] text-ios-secondary">
                      {t("home.session.checkIn")}
                    </Text>
                    <Text className="mt-[2px] text-[15px] font-semibold text-ios-label">
                      {data.session.checkInTime}
                    </Text>
                  </View>
                  <VerticalDivider />
                  <View className="flex-1">
                    <Text className="text-[12.5px] text-ios-secondary">
                      {t("home.session.duration")}
                    </Text>
                    <Text className="mt-[2px] text-[15px] font-semibold text-primary">
                      {formatDuration(data.session.durationMinutes, {
                        hour: t("common.hour"),
                        minute: t("common.minute"),
                      })}
                    </Text>
                  </View>
                  <VerticalDivider />
                  <View className="flex-1">
                    <Text className="text-[12.5px] text-ios-secondary">
                      {t("home.session.estimate")}
                    </Text>
                    <Text className="mt-[2px] text-[15px] font-semibold text-ios-label">
                      {formatCurrency(data.session.estimatedFee, language)}
                    </Text>
                  </View>
                </View>
              </>
            ) : (
              <ListRow
                title={t("home.session.empty")}
                subtitle={t("vehicles.addNew")}
                tint={palette.primary}
                icon={
                  <PlusIcon
                    size={17}
                    color={palette.onPrimary}
                    strokeWidth={2.4}
                  />
                }
                onPress={actions.onOpenVehicles}
                last
              />
            )}
          </Group>

          {/* Cần chú ý */}
          <GroupTitle>{t("home.attention.title")}</GroupTitle>
          <Group>
            <ListRow
              tint={IOS_COLORS.orange}
              icon={<WarnIcon size={17} color="#ffffff" strokeWidth={2.3} />}
              title={t("home.attention.violationTitle", {
                level: data.attention.violationLevel,
              })}
              subtitle={t("home.attention.violationDesc", {
                time: data.attention.violationTime,
                points: data.attention.violationPoints,
              })}
              onPress={actions.onOpenReputation}
            />
            <ListRow
              tint={IOS_COLORS.blue}
              icon={<CardIcon size={17} color="#ffffff" strokeWidth={2.3} />}
              title={t("home.attention.packageTitle", {
                days: data.attention.packageDaysLeft,
              })}
              subtitle={t("home.attention.packageDesc")}
              onPress={actions.onBuyPackage}
              last
            />
          </Group>

          {/* Tình trạng bãi xe */}
          <SectionTitle
            title={t("home.zones.title")}
            right={
              <Pressable
                onPress={actions.onOpenZones}
                className="active:opacity-60"
              >
                <Text className="text-[15px] font-medium text-primary">
                  {t("common.seeAll")}
                </Text>
              </Pressable>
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

          {/* Truy cập nhanh */}
          <GroupTitle>{t("home.quickAccess.title")}</GroupTitle>
          <Group>
            <ListRow
              tint={palette.primary}
              icon={
                <QrIcon size={17} color={palette.onPrimary} strokeWidth={2.2} />
              }
              title={t("home.quickAccess.qr")}
              onPress={actions.onOpenQr}
            />
            <ListRow
              tint={IOS_COLORS.indigo}
              icon={<CardIcon size={17} color="#ffffff" strokeWidth={2.2} />}
              title={t("home.quickAccess.rfid")}
              value={t("home.quickAccess.rfidValue", { count: data.rfidCards })}
              onPress={actions.onOpenRfid}
            />
            <ListRow
              tint={IOS_COLORS.red}
              icon={<PinIcon size={17} color="#ffffff" strokeWidth={2.2} />}
              title={t("home.quickAccess.findCar")}
              onPress={actions.onFindCar}
            />
            <ListRow
              tint={IOS_COLORS.gray}
              icon={<DocIcon size={17} color="#ffffff" strokeWidth={2.2} />}
              title={t("home.quickAccess.complaint")}
              onPress={actions.onOpenReputation}
            />
            <ListRow
              tint={IOS_COLORS.green}
              icon={<CheckIcon size={17} color="#ffffff" strokeWidth={2.6} />}
              title={t("tabs.vehicles")}
              value={String(data.vehicles.length)}
              onPress={actions.onOpenVehicles}
              last
            />
          </Group>
        </View>
      </ScrollView>
    </ScreenContainer>
  );
}
