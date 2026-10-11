import React from 'react';
import { Image, RefreshControl, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  Extrapolation,
  interpolate,
  useAnimatedScrollHandler,
  useAnimatedStyle,
  useSharedValue,
} from 'react-native-reanimated';
import {
  formatCurrency,
  formatSignedCurrency,
  formatTime,
  greetingKey,
  useTranslation,
} from '../../../core/config/i18n';
import { useDisplaySizes, useTheme, withAlpha } from '../../../core/config/theme';
import { useHeroImage } from '../../../shared/hooks/use-hero-image';
import { formatDuration } from '../../../shared/utils/format.util';
import {
  Animated,
  Appear,
  BellIcon,
  BikeIcon,
  BlurView,
  Button,
  CardIcon,
  ChevronRightIcon,
  DocIcon,
  FeatureCard,
  GlassCard,
  GlassShortcut,
  GlassSurface,
  HeaderIconButton,
  ListRow,
  Metric,
  NfcIcon,
  PaletteIcon,
  PinIcon,
  PlateTag,
  PlusIcon,
  PressableScale,
  SectionTitle,
  Separator,
  Skeleton,
  SkeletonText,
  StatusPill,
  Text,
  TicketIcon,
  useFeatureCardTheme,
  useTabBarClearance,
  UserAvatar,
  VerticalDivider,
  WarnIcon,
  ZoneBar,
} from '../../../shared/ui';
import type { HomeViewProps } from './home.types';
import { SessionReveal } from './SessionReveal';

// ============================================================
// Trang chủ: phần đầu là ảnh phong cảnh (người dùng tự chọn cho từng chế độ sáng/tối trong
// "Tuỳ chỉnh trang chủ") mang lời chào và vài nhãn trạng thái nhanh, thẻ ví đè lên mép dưới
// ảnh với kiểu nền người dùng chọn. Ảnh trôi chậm hơn nội dung khi cuộn (parallax) và giãn ra
// khi kéo quá đầu; cuộn qua khỏi ảnh thì hiện thanh tiêu đề kính.
// Lớp kính chỉ nằm ở thanh tab, nút header và nhãn trên ảnh - nội dung giữ thẻ đặc cho dễ đọc.
// ============================================================

/** Chiều cao phần ảnh, chưa tính safe area phía trên. */
const HERO_HEIGHT = 330;
/** Chiều cao thanh tiêu đề thu gọn (chưa tính safe area). */
const BAR_HEIGHT = 48;

export function HomeView({
  data,
  actions,
  isRefreshing,
  onRefresh,
  userName,
  unreadCount,
}: HomeViewProps) {
  const { t, language } = useTranslation();
  const { palette, ios, isDark } = useTheme();
  const insets = useSafeAreaInsets();
  const hero = useHeroImage();
  const tabBarClearance = useTabBarClearance();

  const heroHeight = insets.top + HERO_HEIGHT;
  const scrollY = useSharedValue(0);
  const onScroll = useAnimatedScrollHandler((event) => {
    scrollY.value = event.contentOffset.y;
  });

  const heroStyle = useAnimatedStyle(() => {
    const y = scrollY.value;
    if (y < 0) {
      // Kéo quá đầu: ảnh giãn ra lấp khoảng trống, mép trên vẫn dính đỉnh màn hình.
      return { transform: [{ translateY: -y / 2 }, { scale: 1 - y / heroHeight }] };
    }
    return { transform: [{ translateY: -y * 0.5 }] };
  });

  const barStyle = useAnimatedStyle(() => ({
    opacity: interpolate(
      scrollY.value,
      [HERO_HEIGHT - 190, HERO_HEIGHT - 130],
      [0, 1],
      Extrapolation.CLAMP
    ),
  }));

  const session = data.session;
  const durationLabels = { hour: t('common.hour'), minute: t('common.minute') };
  const hasAttention = !!data.attention.violation || data.attention.packageDaysLeft !== null;
  const packageDays = data.attention.packageDaysLeft;
  // Điểm uy tín đọc từ hồ sơ, nên giữ chỗ theo hồ sơ chứ không theo lần tải trang chủ
  const isProfileLoading = userName === null;

  return (
    <View className="flex-1 bg-ios-bg">
      {/* Ảnh nền phần đầu - nằm sau vùng cuộn */}
      <Animated.View
        pointerEvents="none"
        style={[
          { position: 'absolute', top: 0, left: 0, right: 0, height: heroHeight },
          heroStyle,
        ]}
      >
        <Image
          source={hero.image}
          resizeMode="cover"
          style={{ width: '100%', height: '100%' }}
          accessibilityIgnoresInvertColors
        />
        {/* Hai lớp phủ có chức năng: nửa trên làm dịu ảnh cho chữ chào dễ đọc, nửa dưới hoà
            ảnh vào màu nền để thẻ ví đè lên không bị gờ. */}
        <LinearGradient
          colors={[withAlpha(ios.bg, isDark ? 0.35 : 0.55), withAlpha(ios.bg, 0)]}
          style={{ position: 'absolute', top: 0, left: 0, right: 0, height: '52%' }}
        />
        <LinearGradient
          colors={[withAlpha(ios.bg, 0), ios.bg]}
          style={{ position: 'absolute', bottom: 0, left: 0, right: 0, height: '42%' }}
        />
      </Animated.View>

      <Animated.ScrollView
        onScroll={onScroll}
        scrollEventThrottle={16}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: tabBarClearance }}
        refreshControl={
          <RefreshControl
            refreshing={isRefreshing}
            onRefresh={onRefresh}
            tintColor={ios.label}
            colors={[palette.primary]}
            progressViewOffset={insets.top}
          />
        }
      >
        {/* Lời chào + nhãn trạng thái trên ảnh */}
        <View style={{ paddingTop: insets.top + 6 }} className="px-5">
          <View className="h-[44px] flex-row items-center gap-[10px]">
            <HeaderIconButton
              onPress={actions.onCustomize}
              accessibilityLabel={t('customize.title')}
            >
              <PaletteIcon size={19} color={ios.label} strokeWidth={1.9} />
            </HeaderIconButton>
            <View className="flex-1" />
            <HeaderIconButton
              count={unreadCount}
              onPress={actions.onOpenNotifications}
              accessibilityLabel={t('home.notifications.title')}
            >
              <BellIcon size={19} color={ios.label} strokeWidth={1.9} />
            </HeaderIconButton>
            <PressableScale
              onPress={actions.onOpenProfile}
              scaleTo={0.9}
              accessibilityRole="button"
              accessibilityLabel={t('profile.title')}
            >
              <UserAvatar size={40} ring />
            </PressableScale>
          </View>

          <Appear index={0}>
            <Text className="mt-4 text-[17px] font-medium tracking-tight text-ios-label/80">
              {t('home.hero.greeting', { greeting: t(greetingKey()) })}
            </Text>
            {userName === null ? (
              <SkeletonText size={34} lineHeight={41} width="58%" className="mt-[2px]" />
            ) : (
              <Text
                numberOfLines={1}
                adjustsFontSizeToFit
                minimumFontScale={0.7}
                className="mt-[2px] text-[34px] font-bold leading-[41px] tracking-tighter text-ios-label"
              >
                {userName}
              </Text>
            )}
          </Appear>

          <Appear index={1} className="mt-4 flex-row flex-wrap gap-2">
            <HeroChip
              label={t('home.hero.reputationLabel')}
              value={isProfileLoading ? null : String(data.reputationPoint)}
              onPress={actions.onOpenReputation}
            />
            <HeroChip
              label={t('home.hero.packageLabel')}
              value={
                data.isLoading
                  ? null
                  : packageDays !== null
                    ? t('home.hero.packageDays', { days: packageDays })
                    : t('home.hero.noPackage')
              }
              onPress={actions.onBuyPackage}
            />
          </Appear>
        </View>

        <View className="mt-6 gap-3 px-4">
          {/* Ví - thẻ màu nhấn đè lên mép dưới ảnh */}
          <Appear index={2}>
            <FeatureCard className="p-5">
              <WalletCardContent
                balance={data.walletBalance}
                changeToday={data.walletChangeToday}
                isLoading={data.isLoading}
                onOpenWallet={actions.onOpenWallet}
                onTopUp={actions.onTopUp}
                onBuyPackage={actions.onBuyPackage}
              />
            </FeatureCard>
          </Appear>

          {/* Chỉ số nhanh - chạm vào từng cột để mở màn tương ứng */}
          <Appear index={3}>
            <GlassCard>
              <View className="flex-row py-4">
                <Metric
                  value={data.reputationPoint}
                  label={t('home.metrics.reputation')}
                  onPress={actions.onOpenReputation}
                  isLoading={isProfileLoading}
                />
                <VerticalDivider className="my-1" />
                <Metric
                  value={data.tripsThisMonth}
                  label={t('home.metrics.trips')}
                  onPress={actions.onOpenSession}
                  isLoading={data.isLoading}
                />
                <VerticalDivider className="my-1" />
                <Metric
                  value={data.reminders}
                  label={t('home.metrics.reminders')}
                  tone={data.reminders > 0 ? 'warning' : 'default'}
                  onPress={actions.onOpenSession}
                  isLoading={data.isLoading}
                />
              </View>
            </GlassCard>
          </Appear>

          {/* Xe trong bãi */}
          <Appear index={4}>
            <SectionTitle
              title={t('home.session.title')}
              right={session ? <StatusPill label={t('home.session.parked')} /> : undefined}
            />
            <GlassCard>
              {/* Chưa biết có xe hay không thì giữ chỗ, không hiện tạm thẻ "chưa có xe" rồi
                  mới mở cửa ra thẻ xe. SessionReveal gắn sau khi tải xong nên lần đầu có xe vẫn
                  chạy màn mở cửa. */}
              {data.isLoading ? (
                <SessionSkeleton withButton={!!actions.onOpenNfc} />
              ) : (
                <SessionReveal
                  revealKey={session?.id ?? 'empty'}
                  doorColor={ios.card}
                  seamColor={ios.quaternary}
                >
                  {session ? (
                    <PressableScale onPress={actions.onOpenSession} scaleTo={0.985} dimTo={0.85}>
                      <View className="flex-row items-center gap-3 px-5 pb-4 pt-5">
                        <View className="min-w-0 flex-1">
                          <PlateTag plate={session.plate} size="lg" />
                          {!!session.slot && (
                            <Text
                              numberOfLines={1}
                              className="mt-[8px] text-[14px] text-ios-secondary"
                            >
                              {t('home.session.slotLine', {
                                slot: session.slot,
                                zone: session.zone ?? '',
                              })}
                            </Text>
                          )}
                        </View>
                        <ChevronRightIcon color={ios.tertiary} />
                      </View>

                      <Separator inset={20} />

                      <View className="flex-row px-5 py-4">
                        <SessionFact
                          label={t('home.session.checkIn')}
                          value={formatTime(new Date(session.entryTime), language)}
                        />
                        <SessionFact
                          label={t('home.session.duration')}
                          value={formatDuration(session.durationMinutes, durationLabels)}
                          accent
                        />
                        <SessionFact
                          label={t('home.session.estimate')}
                          value={
                            session.coveredByPackage
                              ? t('home.session.free')
                              : formatCurrency(session.estimatedFee, language)
                          }
                        />
                      </View>
                    </PressableScale>
                  ) : (
                    <View className="flex-row items-center gap-4 p-5">
                      <View className="min-w-0 flex-1 items-start">
                        <Text className="text-[17px] font-semibold tracking-tight text-ios-label">
                          {t('home.session.empty')}
                        </Text>
                        <Text className="mt-[4px] text-[14px] leading-[19px] text-ios-secondary">
                          {actions.onOpenNfc
                            ? t('home.session.emptyDesc')
                            : t('home.session.emptyDescCard')}
                        </Text>
                        {actions.onOpenNfc && (
                          <View className="mt-4">
                            <Button
                              title={t('home.session.tapNfc')}
                              size="sm"
                              variant="secondary"
                              fullWidth={false}
                              onPress={actions.onOpenNfc}
                            />
                          </View>
                        )}
                      </View>
                      {/* Hình minh hoạ duy nhất của thẻ trống: nhắc đúng thao tác cần làm */}
                      <View className="h-[64px] w-[64px] items-center justify-center rounded-full bg-primary/[0.12]">
                        {actions.onOpenNfc ? (
                          <NfcIcon size={30} color={palette.primary} strokeWidth={1.9} />
                        ) : (
                          <CardIcon size={30} color={palette.primary} strokeWidth={1.9} />
                        )}
                      </View>
                    </View>
                  )}
                </SessionReveal>
              )}
            </GlassCard>
          </Appear>

          {/* Cần chú ý */}
          {hasAttention && (
            <Appear index={5}>
              <SectionTitle title={t('home.attention.title')} />
              <GlassCard>
                {data.attention.violation && (
                  <ListRow
                    icon={<WarnIcon size={20} color={ios.orange} strokeWidth={2} />}
                    title={t(data.attention.violation.titleKey)}
                    subtitle={t('home.attention.violationDesc', {
                      time: data.attention.violation.time,
                      points: data.attention.violation.points,
                    })}
                    onPress={actions.onOpenReputation}
                    last={packageDays === null}
                  />
                )}
                {packageDays !== null && (
                  <ListRow
                    icon={<TicketIcon size={20} color={palette.primary} strokeWidth={1.9} />}
                    title={t('home.attention.packageTitle', { days: packageDays })}
                    subtitle={
                      data.attention.packageAutoRenew
                        ? t('home.attention.packageAutoRenewDesc')
                        : t('home.attention.packageDesc')
                    }
                    onPress={actions.onBuyPackage}
                    last
                  />
                )}
              </GlassCard>
            </Appear>
          )}

          {/* Tình trạng bãi xe - chưa có API sức chứa cho người dùng thì ẩn */}
          {data.zones.length > 0 && (
            <Appear index={6}>
              <SectionTitle
                title={t('home.zones.title')}
                right={
                  <PressableScale onPress={actions.onOpenZones} scaleTo={0.94} hitSlop={8}>
                    <Text className="text-[15px] text-primary">{t('common.seeAll')}</Text>
                  </PressableScale>
                }
              />
              <GlassCard>
                {data.zones.map((zone, index) => (
                  <ZoneBar
                    key={zone.id}
                    name={zone.name}
                    freeLabel={t('home.zones.free', {
                      count: Math.max(0, zone.total - zone.used),
                    })}
                    used={zone.used}
                    total={zone.total}
                    warm={zone.used / zone.total >= 0.8}
                    last={index === data.zones.length - 1}
                  />
                ))}
              </GlassCard>
            </Appear>
          )}

          {/* Lối tắt - NFC đã có nút riêng ở thanh tab nên không lặp lại ở đây */}
          <Appear index={7}>
            <SectionTitle title={t('home.quickAccess.title')} />
            <View className="flex-row gap-[10px]">
              <GlassShortcut
                icon={<BikeIcon size={24} color={palette.primary} strokeWidth={1.8} />}
                label={t('tabs.vehicles')}
                onPress={actions.onOpenVehicles}
              />
              <GlassShortcut
                icon={<CardIcon size={24} color={palette.primary} strokeWidth={1.8} />}
                label={t('home.quickAccess.rfidShort')}
                onPress={actions.onOpenRfid}
              />
              <GlassShortcut
                icon={<PinIcon size={24} color={palette.primary} strokeWidth={1.8} />}
                label={t('home.quickAccess.findCarShort')}
                onPress={actions.onFindCar}
              />
              <GlassShortcut
                icon={<DocIcon size={24} color={palette.primary} strokeWidth={1.8} />}
                label={t('home.quickAccess.complaintShort')}
                onPress={actions.onOpenReputation}
              />
            </View>
          </Appear>
        </View>
      </Animated.ScrollView>

      {/* Thanh tiêu đề kính hiện ra khi đã cuộn qua khỏi ảnh */}
      <Animated.View
        pointerEvents="none"
        style={[
          { position: 'absolute', top: 0, left: 0, right: 0, height: insets.top + BAR_HEIGHT },
          barStyle,
        ]}
      >
        <BlurView intensity={70} tint={isDark ? 'dark' : 'light'} className="h-full w-full">
          <View className="h-full w-full bg-ios-bg/70" />
        </BlurView>
        <View
          style={{ top: insets.top, height: BAR_HEIGHT }}
          className="absolute left-0 right-0 items-center justify-center"
        >
          <Text className="text-[17px] font-semibold tracking-tight text-ios-label">
            {t('home.title')}
          </Text>
        </View>
      </Animated.View>

      {/* Mép cuộn kiểu iOS 26: nội dung nhạt dần trước khi trôi xuống dưới thanh tab kính. */}
      <LinearGradient
        pointerEvents="none"
        colors={[withAlpha(ios.bg, 0), withAlpha(ios.bg, 0.9)]}
        style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: 110 }}
      />
    </View>
  );
}

/**
 * Nhãn kính trên ảnh nền: nhãn nhạt + giá trị đậm, không icon - chữ đủ nói lên nội dung, icon
 * nhỏ cạnh chữ chỉ làm rối mặt ảnh. Chạm để mở màn liên quan.
 */
function HeroChip({
  label,
  value,
  onPress,
}: {
  label: string;
  /** null = đang tải, giữ chỗ phần giá trị. */
  value: string | null;
  onPress: () => void;
}) {
  const { component } = useDisplaySizes();
  const height = Math.round(36 * component);

  return (
    <PressableScale
      onPress={onPress}
      scaleTo={0.94}
      accessibilityRole="button"
      accessibilityLabel={value === null ? label : `${label} ${value}`}
    >
      <GlassSurface
        radius={height / 2}
        style={{ height }}
        contentClassName="flex-row items-center gap-[6px] px-[14px]"
      >
        <Text numberOfLines={1} className="text-[13px] font-medium text-ios-secondary">
          {label}
        </Text>
        {value === null ? (
          <SkeletonText size={14.5} width={44} />
        ) : (
          <Text numberOfLines={1} className="text-[14.5px] font-bold tracking-tight text-ios-label">
            {value}
          </Text>
        )}
      </GlassSurface>
    </PressableScale>
  );
}

/** Nội dung thẻ ví - tách riêng để đọc được bộ màu của kiểu thẻ đang chọn. */
function WalletCardContent({
  balance,
  changeToday,
  isLoading,
  onOpenWallet,
  onTopUp,
  onBuyPackage,
}: {
  balance: number;
  changeToday: number;
  isLoading: boolean;
  onOpenWallet: () => void;
  onTopUp: () => void;
  onBuyPackage: () => void;
}) {
  const { t, language } = useTranslation();
  const card = useFeatureCardTheme();
  if (!card) {
    return null;
  }

  return (
    <>
      <View className="flex-row items-center justify-between">
        <Text className={['text-[15px] font-medium', card.muted].join(' ')}>
          {t('home.wallet.label')}
        </Text>
        <PressableScale
          onPress={onOpenWallet}
          scaleTo={0.94}
          hitSlop={8}
          className="flex-row items-center gap-[4px]"
        >
          <Text className={['text-[15px] font-medium', card.link].join(' ')}>
            {t('common.seeDetail')}
          </Text>
          <ChevronRightIcon size={11} color={card.foreground} strokeWidth={2.4} />
        </PressableScale>
      </View>

      {isLoading ? (
        <SkeletonText size={40} lineHeight={46} width="62%" className="mt-[6px]" />
      ) : (
        <Text
          numberOfLines={1}
          adjustsFontSizeToFit
          className={[
            'mt-[6px] text-[40px] font-bold leading-[46px] tracking-tighter',
            card.highlight,
          ].join(' ')}
        >
          {formatCurrency(balance, language)}
        </Text>
      )}

      {!isLoading && changeToday !== 0 && (
        <Text className={['mt-[2px] text-[14px]', card.muted].join(' ')}>
          {t('home.wallet.change', { amount: formatSignedCurrency(changeToday, language) })}
        </Text>
      )}

      <View className="mt-5 flex-row gap-[10px]">
        <View className="flex-1">
          <Button
            title={t('home.wallet.topUp')}
            size="md"
            variant={card.primaryButton}
            onPress={onTopUp}
          />
        </View>
        <View className="flex-1">
          <Button
            title={t('home.wallet.buyPackage')}
            size="md"
            variant={card.secondaryButton}
            onPress={onBuyPackage}
          />
        </View>
      </View>
    </>
  );
}

/** Giữ chỗ thẻ xe trong bãi lúc đang tải - theo bố cục thẻ trống, trường hợp hay gặp nhất. */
function SessionSkeleton({ withButton }: { withButton: boolean }) {
  const { component } = useDisplaySizes();

  return (
    <View className="flex-row items-center gap-4 p-5">
      <View className="min-w-0 flex-1">
        <SkeletonText size={17} width="62%" />
        <SkeletonText size={14} lineHeight={19} width="95%" className="mt-[4px]" />
        <SkeletonText size={14} lineHeight={19} width="70%" />
        {withButton && (
          <Skeleton
            width={124}
            height={Math.round(34 * component)}
            radius={999}
            className="mt-4"
          />
        )}
      </View>
      <Skeleton width={64} height={64} radius={32} />
    </View>
  );
}

/** Một cột thông tin của thẻ xe trong bãi: nhãn nhỏ, giá trị đậm. */
function SessionFact({
  label,
  value,
  accent = false,
}: {
  label: string;
  value: string;
  accent?: boolean;
}) {
  return (
    <View className="min-w-0 flex-1 pr-2">
      <Text numberOfLines={1} className="text-[12.5px] text-ios-secondary">
        {label}
      </Text>
      <Text
        numberOfLines={2}
        className={[
          'mt-[3px] text-[15.5px] font-semibold tracking-tight',
          accent ? 'text-primary' : 'text-ios-label',
        ].join(' ')}
      >
        {value}
      </Text>
    </View>
  );
}
