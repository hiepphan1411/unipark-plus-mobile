import React, { useCallback, useEffect, useRef, useState } from 'react';
import { AppState, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  Easing,
  cancelAnimation,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { formatCurrency, formatTime, useTranslation } from '../../../core/config/i18n';
import { useTheme } from '../../../core/config/theme';
import type { RootStackScreenProps } from '../../../core/navigation/navigation.types';
import { parkingSessionService, vehicleService } from '../../../shared/services/parking.service';
import { phoneCardService } from '../../../shared/services/phone-card.service';
import { useAuthStore } from '../../../shared/store/auth.store';
import { useNfcStore } from '../../../shared/store/nfc.store';
import { useRealtimeStore } from '../../../shared/store/realtime.store';
import type {
  CheckoutPaymentMethod,
  PhoneTapOutcome,
  PhoneTapResult,
  PhoneTapStatus,
  Vehicle,
} from '../../../shared/models/user.model';
import { getApiErrorMessage } from '../../../shared/utils/api-error.util';
import { formatDuration } from '../../../shared/utils/format.util';
import {
  Animated,
  Appear,
  Button,
  CameraIcon,
  CheckIcon,
  Group,
  GroupTitle,
  IOS_SPRING,
  ListRow,
  NavigationHeader,
  NfcIcon,
  PhoneTapIcon,
  PlateTag,
  ScreenContainer,
  Separator,
  Skeleton,
  Text,
  WarnIcon,
} from '../../../shared/ui';
import {
  buildDemoTapResult,
  buildDemoToken,
  DEMO_PLATE,
  DEMO_PROCESSING_MS,
  DEMO_TTL_SECONDS,
} from '../libs/nfc.demo';

// ============================================================
// Chạm điện thoại vào đầu đọc RFID ở cổng (chỉ Android).
//
// Điện thoại phát UID ngẫu nhiên mỗi lần chạm nên không làm thẻ theo UID được. Bấm "Bắt đầu
// chạm" thì app xin Backend một MÃ LƯỢT CHẠM (dùng một lần, sống ~60 giây) rồi bật thẻ giả lập
// (HCE). Chạm đầu đọc: đầu đọc lấy mã, gửi lên Backend qua đúng đường của thẻ RFID - làn nào thì
// vào/ra theo làn đó. App hỏi kết quả theo mã mỗi giây để hiện ngay ở đây.
//
// Thẻ giả lập chỉ trả lời khi đang ở bước chờ chạm; rời màn, huỷ, hết giờ hoặc đầu đọc đã nhận
// mã là tắt ngay. Máy không hỗ trợ thì lối vào màn này đã bị ẩn (useHasNfc).
// ============================================================

type Lane = 'entry' | 'exit';

type Phase =
  | { kind: 'checking' }
  | { kind: 'unsupported' }
  | { kind: 'disabled' }
  | { kind: 'idle' }
  | { kind: 'arming' }
  | { kind: 'waiting'; token: string; expiresAt: number; tapped: boolean; busy: boolean }
  | { kind: 'processing'; token: string; lane: Lane | null }
  | { kind: 'result'; result: PhoneTapResult }
  | { kind: 'expired' }
  | { kind: 'requestError'; message: string };

type Tone = 'accent' | 'success' | 'warning';

const POLL_INTERVAL_MS = 1000;
const TAP_GRACE_MS = 15_000;

/** Lỗi thoáng qua: bấm chạm lại là đủ. */
const RETRYABLE: ReadonlySet<PhoneTapOutcome> = new Set<PhoneTapOutcome>([
  'GATE_BUSY',
  'CAMERA_ERROR',
  'AI_LOW_CONFIDENCE',
  'PLATE_MISMATCH',
  'SYSTEM_ERROR',
]);

const PAYMENT_LABEL_KEYS: Record<CheckoutPaymentMethod, string> = {
  ACTIVE_PACKAGE: 'history.payment.package',
  WALLET_DEDUCTED: 'history.payment.wallet',
  WALLET_DEBT: 'history.payment.debt',
  SEPAY_PENDING: 'history.payment.sepay',
};

export function NfcGateScreen({ navigation }: RootStackScreenProps<'NfcGate'>) {
  const { t, language } = useTranslation();
  const { palette, ios } = useTheme();
  const insets = useSafeAreaInsets();
  const user = useAuthStore((s) => s.user);
  const isBypassMode = useAuthStore((s) => s.isBypassMode);
  const refreshNfc = useNfcStore((s) => s.refresh);
  const bumpSession = useRealtimeStore((s) => s.bumpSession);

  const [phase, setPhase] = useState<Phase>({ kind: 'checking' });
  const [vehicle, setVehicle] = useState<Vehicle | null>(null);
  // Xe mặc định chưa tải xong: giữ chỗ biển số thay vì báo tạm "chưa có xe"
  const [isVehicleLoading, setIsVehicleLoading] = useState(!isBypassMode);
  const [now, setNow] = useState(() => Date.now());

  const mounted = useRef(true);
  /** Mã của lượt đang theo dõi - kết quả mang mã khác (lượt cũ) bị bỏ qua. */
  const currentToken = useRef<string | null>(null);
  /** Mã đang chờ chạm - còn thì rời màn phải huỷ ở Backend. */
  const waitingToken = useRef<string | null>(null);
  const pollInFlight = useRef(false);
  const demoTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const pulse = useSharedValue(0);
  const badge = useSharedValue(0);

  useEffect(() => {
    if (isBypassMode) {
      return;
    }
    void vehicleService
      .listMyVehicles()
      .then((list) => setVehicle(list.find((item) => item.isDefault) ?? list[0] ?? null))
      .catch(() => undefined)
      .finally(() => setIsVehicleLoading(false));
  }, [isBypassMode]);

  /** Tắt thẻ giả lập; mã còn đang chờ thì huỷ luôn ở Backend. */
  const stopCard = useCallback(() => {
    phoneCardService.disarm();
    const token = waitingToken.current;
    waitingToken.current = null;
    if (token && !isBypassMode) {
      void parkingSessionService.cancelPhoneTap(token);
    }
  }, [isBypassMode]);

  const showResult = useCallback(
    (result: PhoneTapResult) => {
      setPhase({ kind: 'result', result });
      if (result.outcome === 'MATCHED') {
        // Trang chủ, lịch sử tự tải lại phiên mới mà không chờ WebSocket
        bumpSession();
      }
    },
    [bumpSession]
  );

  const checkAvailability = useCallback(async () => {
    const availability = await refreshNfc();
    if (!mounted.current) {
      return availability;
    }
    setPhase((current) =>
      availability === 'ready'
        ? current.kind === 'checking' || current.kind === 'disabled'
          ? { kind: 'idle' }
          : current
        : { kind: availability }
    );
    return availability;
  }, [refreshNfc]);

  const start = useCallback(async () => {
    if ((await checkAvailability()) !== 'ready') {
      return;
    }
    setPhase({ kind: 'arming' });
    try {
      const arm = isBypassMode
        ? { token: buildDemoToken(), ttlSeconds: DEMO_TTL_SECONDS }
        : await parkingSessionService.armPhoneTap();
      if (!mounted.current) {
        if (!isBypassMode) {
          void parkingSessionService.cancelPhoneTap(arm.token);
        }
        return;
      }
      const ttlMs = arm.ttlSeconds * 1000;
      phoneCardService.arm(arm.token, ttlMs);
      currentToken.current = arm.token;
      waitingToken.current = arm.token;
      setNow(Date.now());
      setPhase({
        kind: 'waiting',
        token: arm.token,
        expiresAt: Date.now() + ttlMs,
        tapped: false,
        busy: false,
      });
    } catch (error) {
      if (mounted.current) {
        setPhase({ kind: 'requestError', message: getApiErrorMessage(error, language) });
      }
    }
  }, [checkAvailability, isBypassMode, language]);

  const cancel = () => {
    stopCard();
    currentToken.current = null;
    setPhase({ kind: 'idle' });
  };

  // Mở màn: kiểm tra NFC. Rời màn: tắt thẻ giả lập, huỷ mã còn chờ.
  useEffect(() => {
    mounted.current = true;
    void checkAvailability();
    return () => {
      mounted.current = false;
      if (demoTimer.current) {
        clearTimeout(demoTimer.current);
      }
      stopCard();
    };
    // Chỉ chạy một lần khi mở màn
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Đi bật NFC trong Cài đặt rồi quay lại thì tự kiểm tra lại
  useEffect(() => {
    if (phase.kind !== 'disabled') {
      return;
    }
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') {
        void checkAvailability();
      }
    });
    return () => subscription.remove();
  }, [phase.kind, checkAvailability]);

  // Đầu đọc vừa gọi tới thẻ giả lập: báo "Đã chạm" ngay, chưa cần chờ Backend
  useEffect(
    () =>
      phoneCardService.onTap((accepted) => {
        if (!accepted || !mounted.current) {
          return;
        }
        // Chạm sát lúc hết giờ: đầu đọc đã cầm mã, chờ thêm để kịp nhận kết quả
        setPhase((current) =>
          current.kind === 'waiting'
            ? {
                ...current,
                tapped: true,
                busy: false,
                expiresAt: Math.max(current.expiresAt, Date.now() + TAP_GRACE_MS),
              }
            : current
        );
        if (isBypassMode && !demoTimer.current) {
          stopCard();
          setPhase({ kind: 'processing', token: 'demo', lane: 'entry' });
          demoTimer.current = setTimeout(() => {
            demoTimer.current = null;
            if (mounted.current) {
              showResult(buildDemoTapResult(vehicle?.plate ?? DEMO_PLATE));
            }
          }, DEMO_PROCESSING_MS);
        }
      }),
    [isBypassMode, showResult, stopCard, vehicle?.plate]
  );

  const handleStatus = useCallback(
    (token: string, status: PhoneTapStatus) => {
      if (token !== currentToken.current) {
        return;
      }
      if (status.stage !== 'WAITING') {
        // Đầu đọc đã nhận mã (mã đã bị dùng ở Backend) - thẻ giả lập thôi trả lời
        phoneCardService.disarm();
        waitingToken.current = null;
      }
      if (status.stage === 'DONE' && status.result) {
        currentToken.current = null;
        showResult(status.result);
      } else if (status.stage === 'PROCESSING') {
        setPhase((current) =>
          current.kind === 'waiting' ? { kind: 'processing', token, lane: status.direction } : current
        );
      } else if (status.notice === 'GATE_BUSY') {
        setPhase((current) =>
          current.kind === 'waiting' ? { ...current, busy: true, tapped: false } : current
        );
      }
    },
    [showResult]
  );

  // Hỏi kết quả theo mã khi đang chờ chạm / đang xử lý
  const pollToken =
    !isBypassMode && (phase.kind === 'waiting' || phase.kind === 'processing')
      ? phase.token
      : null;
  useEffect(() => {
    if (!pollToken) {
      return;
    }
    const timer = setInterval(() => {
      if (pollInFlight.current) {
        return;
      }
      pollInFlight.current = true;
      parkingSessionService
        .getPhoneTapStatus(pollToken)
        .then((status) => {
          if (mounted.current) {
            handleStatus(pollToken, status);
          }
        })
        .catch((error: { response?: { status?: number } }) => {
          // 404: mã hết hạn/đã huỷ. Lỗi mạng thoáng qua thì hỏi lại lượt sau.
          if (
            mounted.current &&
            error.response?.status === 404 &&
            currentToken.current === pollToken
          ) {
            stopCard();
            currentToken.current = null;
            setPhase({ kind: 'expired' });
          }
        })
        .finally(() => {
          pollInFlight.current = false;
        });
    }, POLL_INTERVAL_MS);
    return () => clearInterval(timer);
  }, [pollToken, handleStatus, stopCard]);

  // Đếm ngược thời gian chờ chạm; hết giờ thì tắt thẻ giả lập
  const waitingExpiresAt = phase.kind === 'waiting' ? phase.expiresAt : null;
  useEffect(() => {
    if (!waitingExpiresAt) {
      return;
    }
    const timer = setInterval(() => {
      const current = Date.now();
      setNow(current);
      if (current >= waitingExpiresAt) {
        stopCard();
        currentToken.current = null;
        setPhase((p) => (p.kind === 'waiting' ? { kind: 'expired' } : p));
      }
    }, 1000);
    return () => clearInterval(timer);
  }, [waitingExpiresAt, stopCard]);

  const tone: Tone =
    phase.kind === 'result' && phase.result.outcome === 'MATCHED'
      ? 'success'
      : phase.kind === 'result' ||
          phase.kind === 'requestError' ||
          phase.kind === 'expired' ||
          phase.kind === 'unsupported' ||
          phase.kind === 'disabled'
        ? 'warning'
        : 'accent';
  const accent = tone === 'success' ? ios.green : tone === 'warning' ? ios.orange : palette.primary;
  const iconColor = tone === 'accent' ? palette.onPrimary : '#ffffff';
  const isAnimating =
    phase.kind === 'arming' || phase.kind === 'waiting' || phase.kind === 'processing';

  useEffect(() => {
    if (isAnimating) {
      pulse.value = 0;
      pulse.value = withRepeat(
        withTiming(1, {
          duration: phase.kind === 'processing' ? 2400 : 1600,
          easing: Easing.out(Easing.ease),
        }),
        -1,
        false
      );
    } else {
      cancelAnimation(pulse);
      pulse.value = withTiming(0, { duration: 200 });
    }
    badge.value = tone === 'success' ? withSpring(1, IOS_SPRING) : 0;
  }, [isAnimating, phase.kind, tone, pulse, badge]);

  useEffect(() => () => cancelAnimation(pulse), [pulse]);

  // Ba vòng lệch pha nhau 1/3 chu kỳ nên sóng lan ra liên tục thay vì giật cục.
  const ringA = useAnimatedStyle(() => ringFrame(pulse.value, 0));
  const ringB = useAnimatedStyle(() => ringFrame(pulse.value, 0.33));
  const ringC = useAnimatedStyle(() => ringFrame(pulse.value, 0.66));
  const badgeStyle = useAnimatedStyle(() => ({
    opacity: badge.value,
    transform: [{ scale: 0.5 + badge.value * 0.5 }],
  }));

  const copy = describePhase(phase, t, language);
  const defaultPlate = vehicle?.plate ?? (isBypassMode ? DEMO_PLATE : null);
  const secondsLeft =
    phase.kind === 'waiting' ? Math.max(0, Math.ceil((phase.expiresAt - now) / 1000)) : 0;
  const goHome = () => navigation.goBack();
  const openVehicles = () => navigation.navigate('MainTabs', { screen: 'Vehicles' });

  const startButton = (title: string) => (
    <Button
      title={title}
      leftIcon={<PhoneTapIcon size={18} color={palette.onPrimary} strokeWidth={2} />}
      onPress={() => void start()}
    />
  );
  const homeButton = (variant?: 'neutral') => (
    <Button title={t('nfc.backHome')} variant={variant} onPress={goHome} />
  );

  const renderActions = () => {
    switch (phase.kind) {
      case 'checking':
      case 'arming':
      case 'processing':
        return null;
      case 'unsupported':
        return homeButton();
      case 'disabled':
        return (
          <Button title={t('nfc.openSettings')} onPress={() => phoneCardService.openSettings()} />
        );
      case 'idle':
        return startButton(t('nfc.start'));
      case 'waiting':
        return <Button title={t('common.cancel')} variant="neutral" onPress={cancel} />;
      case 'expired':
      case 'requestError':
        return (
          <>
            {startButton(t('nfc.again'))}
            {homeButton('neutral')}
          </>
        );
      case 'result': {
        const { outcome } = phase.result;
        if (outcome === 'MATCHED') {
          return <Button title={t('nfc.done')} onPress={goHome} />;
        }
        if (outcome === 'NO_REGISTERED_VEHICLE') {
          return (
            <>
              <Button title={t('nfc.addVehicle')} onPress={openVehicles} />
              {homeButton('neutral')}
            </>
          );
        }
        if (RETRYABLE.has(outcome)) {
          return (
            <>
              {startButton(t('nfc.again'))}
              {homeButton('neutral')}
            </>
          );
        }
        return homeButton();
      }
    }
  };

  const detailRows = buildDetailRows(phase, defaultPlate, t, language);

  return (
    <ScreenContainer>
      <NavigationHeader
        title={t('nfc.title')}
        subtitle={t('nfc.subtitle')}
        onBack={() => navigation.goBack()}
        transparent
      />

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ padding: 16, paddingBottom: insets.bottom + 32 }}
      >
        {/* Vùng chạm */}
        <Appear index={0}>
          <View className="items-center py-6">
            <View className="h-[220px] w-[220px] items-center justify-center">
              {isAnimating && (
                <>
                  <PulseRing style={ringA} color={accent} />
                  <PulseRing style={ringB} color={accent} />
                  <PulseRing style={ringC} color={accent} />
                </>
              )}

              <View className="h-[136px] w-[136px] items-center justify-center rounded-full bg-ios-card">
                <View
                  style={{ backgroundColor: accent }}
                  className="h-[96px] w-[96px] items-center justify-center rounded-full"
                >
                  {tone === 'success' ? (
                    <Animated.View style={badgeStyle}>
                      <CheckIcon size={44} color={iconColor} strokeWidth={3} />
                    </Animated.View>
                  ) : tone === 'warning' ? (
                    <WarnIcon size={40} color={iconColor} strokeWidth={2.2} />
                  ) : phase.kind === 'processing' ? (
                    <CameraIcon size={40} color={iconColor} strokeWidth={2} />
                  ) : (
                    <NfcIcon size={44} color={iconColor} strokeWidth={2.1} />
                  )}
                </View>
              </View>
            </View>

            <Text className="mt-5 text-center text-[24px] font-bold tracking-tight text-ios-label">
              {copy.title}
            </Text>
            <Text className="mt-[8px] px-4 text-center text-[15px] leading-[21px] text-ios-secondary">
              {copy.desc}
            </Text>
            {phase.kind === 'waiting' && phase.busy && (
              <Text className="mt-[8px] px-4 text-center text-[15px] font-semibold leading-[21px] text-ios-orange">
                {t('nfc.busyNotice')}
              </Text>
            )}
            {phase.kind === 'waiting' && (
              <Text className="mt-[8px] text-center text-[13px] text-ios-secondary">
                {t('nfc.countdown', { seconds: secondsLeft })}
              </Text>
            )}
            {phase.kind === 'result' && phase.result.requiresGuard && (
              <Text className="mt-[8px] px-4 text-center text-[15px] font-semibold leading-[21px] text-ios-label">
                {t('nfc.guardNotified')}
              </Text>
            )}

            <View className="mt-6 w-full gap-[10px]">{renderActions()}</View>
          </View>
        </Appear>

        {/* Chi tiết lượt vừa chạm */}
        {detailRows.length > 0 && (
          <Appear index={1}>
            <GroupTitle>{t('nfc.detailTitle')}</GroupTitle>
            <Group>
              {detailRows.map((row, index) => (
                <ListRow
                  key={row.key}
                  title={row.title}
                  value={row.plate ? undefined : row.value}
                  rightSlot={row.plate ? <PlateTag plate={row.plate} size="sm" /> : undefined}
                  showChevron={false}
                  last={index === detailRows.length - 1}
                />
              ))}
            </Group>
          </Appear>
        )}

        {/* Tài khoản dùng ở cổng */}
        <Appear index={2}>
          <GroupTitle>{t('nfc.accountTitle')}</GroupTitle>
          <Group>
            <ListRow
              title={user?.fullName || user?.email || t('roles.student')}
              subtitle={user?.fullName ? user.email : undefined}
              showChevron={false}
            />
            <ListRow
              title={t('nfc.vehicleLabel')}
              value={defaultPlate || isVehicleLoading ? undefined : t('nfc.noVehicle')}
              rightSlot={
                isVehicleLoading ? (
                  <Skeleton width={88} height={24} radius={7} />
                ) : defaultPlate ? (
                  <PlateTag plate={defaultPlate} size="sm" />
                ) : undefined
              }
              showChevron={false}
              last
            />
          </Group>
        </Appear>

        {/* Mẹo chạm */}
        <Appear index={3}>
          <GroupTitle>{t('nfc.tipsTitle')}</GroupTitle>
          <Group>
            {(['one', 'two', 'three'] as const).map((key, index) => (
              <React.Fragment key={key}>
                <View className="flex-row items-start gap-3 px-4 py-[12px]">
                  <Text className="w-[14px] text-[15px] font-semibold text-ios-secondary">
                    {index + 1}
                  </Text>
                  <Text className="min-w-0 flex-1 text-[15px] leading-[20px] text-ios-label">
                    {t('nfc.tips.' + key)}
                  </Text>
                </View>
                {index < 2 && <Separator inset={42} />}
              </React.Fragment>
            ))}
          </Group>
        </Appear>
      </ScrollView>
    </ScreenContainer>
  );
}

type Translate = ReturnType<typeof useTranslation>['t'];
type Language = ReturnType<typeof useTranslation>['language'];

/** Tiêu đề + mô tả lớn dưới vùng chạm. */
function describePhase(
  phase: Phase,
  t: Translate,
  language: Language
): { title: string; desc: string } {
  switch (phase.kind) {
    case 'result':
      return describeResult(phase.result, t, language);
    case 'requestError':
      return { title: t('nfc.requestError.title'), desc: phase.message };
    case 'waiting':
      return phase.tapped
        ? { title: t('nfc.tapped.title'), desc: t('nfc.tapped.desc') }
        : { title: t('nfc.waiting.title'), desc: t('nfc.waiting.desc') };
    case 'processing':
      return {
        title: t('nfc.processing.title'),
        desc: t(`nfc.processing.desc.${phase.lane ?? 'any'}`),
      };
    default:
      return { title: t(`nfc.${phase.kind}.title`), desc: t(`nfc.${phase.kind}.desc`) };
  }
}

function describeResult(
  result: PhoneTapResult,
  t: Translate,
  language: Language
): { title: string; desc: string } {
  const { outcome, session, direction } = result;
  if (outcome === 'MATCHED') {
    const title = t(`nfc.outcomes.MATCHED.title.${direction}`);
    if (direction === 'entry' || !session) {
      return {
        title,
        desc: t('nfc.outcomes.MATCHED.desc.entry', {
          plate: session?.plate ?? '',
          time: formatTime(new Date(session?.entryTime ?? Date.now()), language),
        }),
      };
    }
    const fee = formatCurrency(Number(session.fee ?? 0), language);
    const key =
      session.paymentMethod === 'ACTIVE_PACKAGE' || session.coveredByPackage
        ? 'package'
        : session.paymentMethod === 'WALLET_DEBT'
          ? 'debt'
          : 'wallet';
    return { title, desc: t(`nfc.outcomes.MATCHED.desc.${key}`, { fee }) };
  }
  if (outcome === 'ALREADY_PARKED' && session) {
    return {
      title: t('nfc.outcomes.ALREADY_PARKED.title'),
      desc: t('nfc.outcomes.ALREADY_PARKED.desc', {
        plate: session.plate,
        time: formatTime(new Date(session.entryTime), language),
      }),
    };
  }
  return {
    title: t(`nfc.outcomes.${outcome}.title`),
    desc: t(`nfc.outcomes.${outcome}.desc`, { plate: result.detectedPlate ?? '' }),
  };
}

interface DetailRow {
  key: string;
  title: string;
  value?: string;
  plate?: string;
}

/** Bảng thông tin dưới vùng chạm: làn, biển số và (khi ra) phí của lượt vừa xử lý. */
function buildDetailRows(
  phase: Phase,
  defaultPlate: string | null,
  t: Translate,
  language: Language
): DetailRow[] {
  if (phase.kind !== 'processing' && phase.kind !== 'result') {
    return [];
  }
  const result = phase.kind === 'result' ? phase.result : null;
  const lane = result ? result.direction : phase.kind === 'processing' ? phase.lane : null;
  const rows: DetailRow[] = [];
  if (lane) {
    rows.push({ key: 'lane', title: t('nfc.detail.lane'), value: t(`nfc.lane.${lane}`) });
  }

  const session = result?.session ?? null;
  const plate = session?.plate ?? result?.detectedPlate ?? defaultPlate;
  if (plate) {
    rows.push({
      key: 'plate',
      title: result?.detectedPlate && !session ? t('nfc.detail.detected') : t('nfc.detail.plate'),
      plate,
    });
  }

  if (session && result?.outcome === 'MATCHED') {
    if (lane === 'entry') {
      rows.push({
        key: 'entry',
        title: t('nfc.detail.entryTime'),
        value: formatTime(new Date(session.entryTime), language),
      });
    } else {
      if (session.durationMinutes != null) {
        rows.push({
          key: 'duration',
          title: t('nfc.detail.duration'),
          value: formatDuration(session.durationMinutes, {
            hour: t('common.hour'),
            minute: t('common.minute'),
          }),
        });
      }
      rows.push({
        key: 'fee',
        title: t('nfc.detail.fee'),
        value:
          session.coveredByPackage || session.paymentMethod === 'ACTIVE_PACKAGE'
            ? t('home.session.free')
            : formatCurrency(Number(session.fee ?? 0), language),
      });
      if (session.paymentMethod) {
        rows.push({
          key: 'payment',
          title: t('nfc.detail.payment'),
          value: t(PAYMENT_LABEL_KEYS[session.paymentMethod]),
        });
      }
    }
  }
  return rows;
}

/** Tính độ mờ và tỉ lệ của một vòng sóng tại thời điểm hiện tại. */
function ringFrame(progress: number, delay: number) {
  'worklet';
  const shifted = (progress + delay) % 1;
  return {
    opacity: (1 - shifted) * 0.55,
    transform: [{ scale: 0.55 + shifted * 0.75 }],
  };
}

/** Một vòng sóng lan ra từ tâm vùng chạm. */
function PulseRing({
  style,
  color,
}: {
  style: ReturnType<typeof useAnimatedStyle>;
  color: string;
}) {
  return (
    <Animated.View
      pointerEvents="none"
      style={[
        {
          position: 'absolute',
          width: 220,
          height: 220,
          borderRadius: 110,
          borderWidth: 2,
          borderColor: color,
        },
        style,
      ]}
    />
  );
}
