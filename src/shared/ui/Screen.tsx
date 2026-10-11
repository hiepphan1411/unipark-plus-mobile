import React, { useState } from 'react';
import { View } from 'react-native';
import type { RefreshControlProps, ViewStyle } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  Extrapolation,
  interpolate,
  runOnJS,
  useAnimatedReaction,
  useAnimatedStyle,
  useSharedValue,
} from 'react-native-reanimated';
import { useTranslation } from '../../core/config/i18n';
import { useDisplaySizes, useTheme, withAlpha } from '../../core/config/theme';
import { BlurView } from './blur';
import { GlassButton } from './Glass';
import { ChevronLeftIcon } from './icons';
import { Animated, useCollapsibleHeader } from './motion';
import { useTabBarClearance } from './TabBar';
import type { CollapsibleHeaderMotion } from './motion';
import { Text } from './Text';

// ============================================================
// Khung màn hình dùng chung.
//
// Mọi màn đi qua đúng những component này: nền, header co giãn, thanh điều hướng
// màn con. Màu lấy từ token theo chế độ nên một màn chỉ viết một lần là chạy đúng
// ở cả chế độ sáng lẫn tối.
// ============================================================

/** Chiều cao phần thân header khi nở hết và khi đã co lại (chưa tính safe area). */
const HEADER_EXPANDED = 92;
const HEADER_COLLAPSED = 48;
/** Chiều cao dòng tiêu đề lớn (34px) ở cỡ "Vừa" - tiêu đề phóng to thì header nở thêm đúng phần này. */
const TITLE_LINE = 41;

/**
 * Chiều cao header khi nở hết theo hệ số tiêu đề của "Cỡ hiển thị", và quãng dịch tâm tiêu đề
 * về giữa thanh đã co (48px): tâm tiêu đề nằm ở 40 + 2 + dòng/2, tâm thanh co ở 24.
 */
function headerMetrics(titleScale: number): { expanded: number; titleShift: number } {
  const line = TITLE_LINE * titleScale;
  return {
    expanded: Math.round(HEADER_EXPANDED + TITLE_LINE * (titleScale - 1)),
    titleShift: 42 + line / 2 - HEADER_COLLAPSED / 2,
  };
}
/** 34px -> 19px: tỉ lệ thu nhỏ của tiêu đề lớn khi cuộn. */
const TITLE_SCALE = 0.56;

export function ScreenContainer({
  children,
  className = '',
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return <View className={['flex-1 bg-ios-bg', className].join(' ')}>{children}</View>;
}

/**
 * Tiêu đề lớn kiểu iOS biết co lại và tự ẩn theo hướng cuộn.
 *
 * - vuốt lên: dòng phụ và cụm nút mờ đi, tiêu đề thu nhỏ, rồi cả thanh
 *   trượt khỏi màn hình;
 * - vuốt xuống: thanh trở lại ngay lập tức.
 *
 * Header nằm đè lên nội dung nên vùng cuộn phải chừa `useHeaderPadding()`.
 */
export function CollapsibleHeader({
  title,
  eyebrow,
  right,
  motion,
}: {
  title: string;
  eyebrow?: string;
  right?: React.ReactNode;
  motion: CollapsibleHeaderMotion;
}) {
  const insets = useSafeAreaInsets();
  const { isDark } = useTheme();
  const { title: titleScale } = useDisplaySizes();
  const { expanded, titleShift } = headerMetrics(titleScale);
  const { collapse, hidden } = motion;

  const titleWidth = useSharedValue(0);
  // pointerEvents không đổi được từ luồng UI, nên bám theo một cờ React nhỏ
  // để cụm nút đã mờ hẳn thì không còn bắt chạm.
  const [actionsHidden, setActionsHidden] = useState(false);

  useAnimatedReaction(
    () => collapse.value > 0.75,
    (isCollapsed, previous) => {
      if (isCollapsed !== previous) {
        runOnJS(setActionsHidden)(isCollapsed);
      }
    },
    [collapse]
  );

  const containerStyle = useAnimatedStyle(() => ({
    height:
      insets.top + interpolate(collapse.value, [0, 1], [expanded, HEADER_COLLAPSED]),
    transform: [{ translateY: -hidden.value * (insets.top + HEADER_COLLAPSED) }],
  }));

  const backdropStyle = useAnimatedStyle(() => ({
    opacity: interpolate(collapse.value, [0, 0.35], [0, 1], Extrapolation.CLAMP),
  }));

  const eyebrowStyle = useAnimatedStyle(() => ({
    opacity: interpolate(collapse.value, [0, 0.45], [1, 0], Extrapolation.CLAMP),
    transform: [{ translateY: -collapse.value * 6 }],
  }));

  const actionsStyle = useAnimatedStyle(() => ({
    opacity: interpolate(collapse.value, [0, 0.55], [1, 0], Extrapolation.CLAMP),
    transform: [
      { translateY: -collapse.value * 6 },
      { scale: 1 - collapse.value * 0.18 },
    ],
  }));

  const titleStyle = useAnimatedStyle(() => {
    const scale = interpolate(collapse.value, [0, 1], [1, TITLE_SCALE]);
    return {
      transform: [
        // đưa tâm tiêu đề (y≈62) về giữa thanh đã co (48px)
        { translateY: -collapse.value * titleShift },
        // scale của RN lấy tâm ở giữa; bù lại để tiêu đề co về phía mép trái.
        { translateX: (-titleWidth.value * (1 - scale)) / 2 },
        { scale },
      ],
    };
  });

  return (
    <Animated.View
      pointerEvents="box-none"
      style={[
        { position: 'absolute', top: 0, left: 0, right: 0, zIndex: 30, overflow: 'hidden' },
        containerStyle,
      ]}
    >
      <Animated.View
        pointerEvents="none"
        style={[{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 }, backdropStyle]}
      >
        {/* iOS 26 bỏ vạch kẻ dưới thanh điều hướng, chỉ còn lớp mờ. */}
        <BlurView intensity={70} tint={isDark ? 'dark' : 'light'} className="h-full w-full">
          {/* Lớp phủ cố ý nhạt: chỉ đủ tách chữ khỏi nội dung trôi bên dưới. */}
          <View className="h-full w-full bg-ios-bg/70" />
        </BlurView>
      </Animated.View>

      <View pointerEvents="box-none" style={{ paddingTop: insets.top }} className="px-5">
        <View pointerEvents="box-none" className="h-[40px] flex-row items-center justify-between">
          <Animated.View style={[{ flex: 1 }, eyebrowStyle]}>
            {!!eyebrow && (
              <Text
                numberOfLines={1}
                className="text-[13px] font-medium tracking-tight text-ios-secondary"
              >
                {eyebrow}
              </Text>
            )}
          </Animated.View>
          <Animated.View
            pointerEvents={actionsHidden ? 'none' : 'box-none'}
            style={actionsStyle}
          >
            <View pointerEvents="box-none" className="flex-row items-center gap-[10px]">
              {right}
            </View>
          </Animated.View>
        </View>

        <Animated.View
          style={[{ marginTop: 2, alignSelf: 'flex-start' }, titleStyle]}
          onLayout={(event) => {
            titleWidth.value = event.nativeEvent.layout.width;
          }}
        >
          <Text
            numberOfLines={1}
            className="text-[34px] font-bold leading-[41px] tracking-tighter text-ios-label"
          >
            {title}
          </Text>
        </Animated.View>
      </View>
    </Animated.View>
  );
}

/** Khoảng chừa phía trên vùng cuộn để nội dung không nằm dưới header. */
export function useHeaderPadding(): number {
  const insets = useSafeAreaInsets();
  const { title } = useDisplaySizes();
  return insets.top + headerMetrics(title).expanded + 8;
}

/**
 * Màn hình danh sách hoàn chỉnh: nền theo phong cách, header co giãn và vùng
 * cuộn đã nối sẵn vào chuyển động của header.
 */
export function CollapsibleScreen({
  title,
  eyebrow,
  right,
  children,
  refreshControl,
  /** Chừa chỗ cho thanh tab nổi ở đáy; mặc định theo chiều cao thanh tab hiện tại. */
  bottomInset,
  contentStyle,
}: {
  title: string;
  eyebrow?: string;
  right?: React.ReactNode;
  children: React.ReactNode;
  refreshControl?: React.ReactElement<RefreshControlProps>;
  bottomInset?: number;
  contentStyle?: ViewStyle;
}) {
  const motion = useCollapsibleHeader();
  const paddingTop = useHeaderPadding();
  const tabBarClearance = useTabBarClearance();
  const { ios } = useTheme();

  // Header nằm đè lên vùng cuộn nên spinner phải được đẩy xuống dưới nó,
  // nếu không nó quay ở sau lớp kính và người dùng không thấy gì.
  const offsetRefreshControl = refreshControl
    ? React.cloneElement(refreshControl, { progressViewOffset: paddingTop - 24 })
    : undefined;

  return (
    <ScreenContainer>
      <CollapsibleHeader title={title} eyebrow={eyebrow} right={right} motion={motion} />

      <Animated.ScrollView
        onScroll={motion.scrollHandler}
        scrollEventThrottle={16}
        showsVerticalScrollIndicator={false}
        refreshControl={offsetRefreshControl}
        contentContainerStyle={[
          { paddingTop, paddingBottom: bottomInset ?? tabBarClearance },
          contentStyle,
        ]}
      >
        {children}
      </Animated.ScrollView>

      {/* Mép cuộn kiểu iOS 26: nội dung nhạt dần trước khi trôi xuống dưới thanh tab kính. */}
      <LinearGradient
        pointerEvents="none"
        colors={[withAlpha(ios.bg, 0), withAlpha(ios.bg, 0.9)]}
        style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: 110 }}
      />
    </ScreenContainer>
  );
}

/** Thanh tiêu đề có nút quay lại, dùng cho màn con (Cài đặt, Thanh toán…). */
export function NavigationHeader({
  title,
  onBack,
  right,
  subtitle,
  /** Trong suốt để nội dung phía sau nhìn xuyên qua (màn NFC, thanh toán). */
  transparent = false,
}: {
  title: string;
  onBack?: () => void;
  right?: React.ReactNode;
  subtitle?: string;
  transparent?: boolean;
}) {
  const insets = useSafeAreaInsets();
  const { ios } = useTheme();
  const { t } = useTranslation();

  const back = onBack ? (
    <GlassButton onPress={onBack} accessibilityLabel={t('common.back')}>
      <ChevronLeftIcon size={20} color={ios.label} strokeWidth={2.4} />
    </GlassButton>
  ) : null;

  return (
    <View
      style={{ paddingTop: insets.top + 6 }}
      className={['z-20 px-4 pb-3', transparent ? '' : 'bg-ios-bg'].join(' ')}
    >
      {/* Tiêu đề canh giữa như thanh điều hướng iOS; hai cột bên rộng bằng nhau để không lệch. */}
      <View className="min-h-[44px] flex-row items-center">
        <View className="w-[64px] items-start">{back}</View>
        <View className="min-w-0 flex-1 items-center">
          <Text
            numberOfLines={1}
            className="text-[17px] font-semibold tracking-tight text-ios-label"
          >
            {title}
          </Text>
          {!!subtitle && (
            <Text numberOfLines={1} className="mt-[1px] text-[12px] text-ios-secondary">
              {subtitle}
            </Text>
          )}
        </View>
        <View className="w-[64px] flex-row items-center justify-end">{right}</View>
      </View>
    </View>
  );
}

/** Nút tròn kính trên header (chuông thông báo, thêm mới…). */
export function HeaderIconButton({
  children,
  onPress,
  badge = false,
  /** Số chưa đọc; > 0 thì thay chấm đỏ bằng con số. */
  count,
  accessibilityLabel,
}: {
  children: React.ReactNode;
  onPress?: () => void;
  badge?: boolean;
  count?: number;
  accessibilityLabel?: string;
}) {
  const showCount = typeof count === 'number' && count > 0;

  return (
    <View>
      <GlassButton onPress={onPress} accessibilityLabel={accessibilityLabel}>
        {children}
      </GlassButton>
      {(badge || showCount) && (
        <View
          pointerEvents="none"
          className={[
            'absolute -right-[3px] -top-[3px] items-center justify-center rounded-full border-[1.5px] border-ios-bg bg-ios-red',
            showCount ? 'h-[18px] min-w-[18px] px-[4px]' : 'h-[10px] w-[10px]',
          ].join(' ')}
        >
          {showCount && (
            <Text className="text-[10px] font-bold leading-[12px] text-white">
              {count > 9 ? '9+' : count}
            </Text>
          )}
        </View>
      )}
    </View>
  );
}

/** Khối rỗng khi danh sách chưa có dữ liệu. */
export function EmptyState({
  icon,
  title,
  description,
  action,
}: {
  icon?: React.ReactNode;
  title: string;
  description?: string;
  action?: React.ReactNode;
}) {
  return (
    <View className="items-center px-8 py-12">
      {!!icon && <View className="mb-4">{icon}</View>}
      <Text className="text-center text-[17px] font-semibold tracking-tight text-ios-label">
        {title}
      </Text>
      {!!description && (
        <Text className="mt-[6px] text-center text-[14px] leading-[19px] text-ios-secondary">
          {description}
        </Text>
      )}
      {!!action && <View className="mt-5 w-full">{action}</View>}
    </View>
  );
}
