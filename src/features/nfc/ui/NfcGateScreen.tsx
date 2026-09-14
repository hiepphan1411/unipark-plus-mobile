import React, { useEffect, useRef, useState } from 'react';
import { ScrollView, Text, View } from 'react-native';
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
import { formatTime, useTranslation } from '../../../core/config/i18n';
import { IOS_COLORS, useTheme } from '../../../core/config/theme';
import type { RootStackScreenProps } from '../../../core/navigation/navigation.types';
import { vehicleService } from '../../../shared/services/parking.service';
import { useAuthStore } from '../../../shared/store/auth.store';
import type { Vehicle } from '../../../shared/models/user.model';
import {
  Animated,
  Appear,
  BikeIcon,
  Button,
  CheckIcon,
  Group,
  GroupTitle,
  IOS_SPRING,
  IdCardIcon,
  ListRow,
  NavigationHeader,
  NfcIcon,
  PhoneTapIcon,
  ScreenContainer,
  WarnIcon,
} from '../../../shared/ui';

// ============================================================
// Chạm NFC tại cổng - thay cho màn quét mã QR trước đây.
//
// Dự án chưa cài module NFC gốc (react-native-nfc-manager cần bản build
// native riêng) và unipark-plus-core cũng chưa có endpoint xác thực cổng qua
// NFC, nên màn này chạy ở chế độ mô phỏng: bấm "Bắt đầu chạm" là chuỗi hoạt
// ảnh chạy rồi luôn trả kết quả thành công.
//
// Khi có module thật: thay startScan bằng NfcManager.requestTechnology rồi gọi
// endpoint xác thực, và đặt state thành 'error' khi đầu đọc không bắt được thẻ
// hoặc Backend từ chối. Bốn trạng thái bên dưới đã dựng sẵn đủ giao diện nên
// phần hiển thị không phải sửa gì.
// ============================================================

type ScanState = 'idle' | 'scanning' | 'success' | 'error';

/** Thời gian mô phỏng một lần bắt tay với đầu đọc. */
const SIMULATED_SCAN_MS = 2200;
const DEMO_GATE = 'GATE_IN_01';

export function NfcGateScreen({ navigation }: RootStackScreenProps<'NfcGate'>) {
  const { t, language } = useTranslation();
  const { palette, isGlass } = useTheme();
  const insets = useSafeAreaInsets();
  const user = useAuthStore((s) => s.user);
  const isBypassMode = useAuthStore((s) => s.isBypassMode);

  const [state, setState] = useState<ScanState>('idle');
  const [vehicle, setVehicle] = useState<Vehicle | null>(null);
  const [scannedAt, setScannedAt] = useState<Date | null>(null);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const pulse = useSharedValue(0);
  const badge = useSharedValue(0);

  useEffect(() => {
    if (isBypassMode) {
      return;
    }
    void vehicleService
      .listMyVehicles()
      .then((list) => setVehicle(list.find((item) => item.isDefault) ?? list[0] ?? null))
      .catch(() => undefined);
  }, [isBypassMode]);

  useEffect(
    () => () => {
      if (timerRef.current) {
        clearTimeout(timerRef.current);
      }
      cancelAnimation(pulse);
    },
    [pulse]
  );

  const startScan = () => {
    setState('scanning');
    badge.value = 0;
    pulse.value = 0;
    pulse.value = withRepeat(
      withTiming(1, { duration: 1600, easing: Easing.out(Easing.ease) }),
      -1,
      false
    );

    timerRef.current = setTimeout(() => {
      cancelAnimation(pulse);
      pulse.value = withTiming(0, { duration: 200 });
      setScannedAt(new Date());
      setState('success');
      badge.value = withSpring(1, IOS_SPRING);
    }, SIMULATED_SCAN_MS);
  };

  const reset = () => {
    if (timerRef.current) {
      clearTimeout(timerRef.current);
    }
    cancelAnimation(pulse);
    pulse.value = 0;
    badge.value = 0;
    setState('idle');
  };

  // Ba vòng lệch pha nhau 1/3 chu kỳ nên sóng lan ra liên tục thay vì giật cục.
  const ringA = useAnimatedStyle(() => ringFrame(pulse.value, 0));
  const ringB = useAnimatedStyle(() => ringFrame(pulse.value, 0.33));
  const ringC = useAnimatedStyle(() => ringFrame(pulse.value, 0.66));

  const badgeStyle = useAnimatedStyle(() => ({
    opacity: badge.value,
    transform: [{ scale: 0.5 + badge.value * 0.5 }],
  }));

  const isSuccess = state === 'success';
  const accent = isSuccess ? IOS_COLORS.green : isGlass ? palette.primaryLight : palette.primary;

  const stateKey: Record<ScanState, string> = {
    idle: 'nfc.idle',
    scanning: 'nfc.scanning',
    success: 'nfc.success',
    error: 'nfc.error',
  };

  const identifier = String(user?.id ?? 'guest');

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
              {state === 'scanning' && (
                <>
                  <PulseRing style={ringA} color={accent} />
                  <PulseRing style={ringB} color={accent} />
                  <PulseRing style={ringC} color={accent} />
                </>
              )}

              <View
                className={[
                  'h-[132px] w-[132px] items-center justify-center rounded-full border-[0.5px]',
                  isGlass ? 'border-white/30 bg-white/[0.14]' : 'border-black/[0.05] bg-ios-card',
                ].join(' ')}
              >
                <View
                  style={{ backgroundColor: isSuccess ? IOS_COLORS.green : accent }}
                  className="h-[92px] w-[92px] items-center justify-center rounded-full"
                >
                  {isSuccess ? (
                    <Animated.View style={badgeStyle}>
                      <CheckIcon size={44} color="#ffffff" strokeWidth={3} />
                    </Animated.View>
                  ) : state === 'error' ? (
                    <WarnIcon size={40} color="#ffffff" strokeWidth={2.2} />
                  ) : (
                    <NfcIcon
                      size={44}
                      color={isGlass ? palette.glassDeep : palette.onPrimary}
                      strokeWidth={2.1}
                    />
                  )}
                </View>
              </View>
            </View>

            <Text
              className={[
                'mt-5 text-center text-[22px] font-bold tracking-tight',
                isGlass ? 'text-white' : 'text-ios-label',
              ].join(' ')}
            >
              {isSuccess
                ? t('nfc.success.title')
                : t(`${stateKey[state]}.title`, {})}
            </Text>
            <Text
              className={[
                'mt-[8px] px-4 text-center text-[14px] leading-[20px]',
                isGlass ? 'text-white/60' : 'text-ios-secondary',
              ].join(' ')}
            >
              {isSuccess
                ? t('nfc.success.desc', {
                    plate: vehicle?.plate ?? '59F1-987.65',
                    gate: DEMO_GATE,
                    time: formatTime(scannedAt ?? new Date(), language),
                  })
                : t(`${stateKey[state]}.desc`, {})}
            </Text>

            <View className="mt-6 w-full gap-[10px]">
              {state === 'idle' && (
                <Button
                  title={t('nfc.start')}
                  leftIcon={
                    <PhoneTapIcon
                      size={17}
                      color={isGlass ? palette.glassDeep : palette.onPrimary}
                      strokeWidth={2}
                    />
                  }
                  onPress={startScan}
                />
              )}
              {state === 'scanning' && (
                <Button title={t('common.cancel')} variant="secondary" onPress={reset} />
              )}
              {(state === 'success' || state === 'error') && (
                <>
                  <Button title={t('nfc.again')} variant="secondary" onPress={reset} />
                  <Button
                    title={t('nfc.backHome')}
                    variant={isGlass ? 'neutral' : 'neutral'}
                    onPress={() => navigation.goBack()}
                  />
                </>
              )}
            </View>
          </View>
        </Appear>

        {/* Thẻ định danh */}
        <Appear index={1}>
          <GroupTitle>{t('nfc.cardTitle')}</GroupTitle>
          <Group>
            <ListRow
              tint={IOS_COLORS.indigo}
              icon={<IdCardIcon size={17} color="#ffffff" strokeWidth={2} />}
              title={user?.fullName || user?.email || t('roles.student')}
              subtitle={t('nfc.uid', { uid: identifier.slice(0, 12).toUpperCase() })}
              showChevron={false}
            />
            <ListRow
              tint={palette.primary}
              icon={<BikeIcon size={17} color={palette.onPrimary} strokeWidth={2} />}
              title={t('nfc.vehicleLabel')}
              value={vehicle?.plate ?? '59F1-987.65'}
              showChevron={false}
              last
            />
          </Group>
        </Appear>

        {/* Mẹo chạm */}
        <Appear index={2}>
          <GroupTitle>{t('nfc.tipsTitle')}</GroupTitle>
          <Group>
            <View className="gap-[13px] p-4">
              {(['one', 'two', 'three'] as const).map((key, index) => (
                <View key={key} className="flex-row items-start gap-[10px]">
                  <View
                    className={[
                      'mt-[1px] h-[20px] w-[20px] items-center justify-center rounded-full',
                      isGlass ? 'bg-white/[0.18]' : 'bg-primary/[0.12]',
                    ].join(' ')}
                  >
                    <Text
                      className={[
                        'text-[11px] font-bold',
                        isGlass ? 'text-white' : 'text-primary',
                      ].join(' ')}
                    >
                      {index + 1}
                    </Text>
                  </View>
                  <Text
                    className={[
                      'min-w-0 flex-1 text-[13.5px] leading-[19px]',
                      isGlass ? 'text-white/75' : 'text-ios-label',
                    ].join(' ')}
                  >
                    {t(`nfc.tips.${key}`)}
                  </Text>
                </View>
              ))}
            </View>
          </Group>
        </Appear>

        <Text
          className={[
            'mt-5 px-1 text-center text-[11.5px] leading-[16px]',
            isGlass ? 'text-white/35' : 'text-ios-tertiary',
          ].join(' ')}
        >
          {t('nfc.pendingApi')}
        </Text>
      </ScrollView>
    </ScreenContainer>
  );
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
