import React, { useCallback, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import type { RefreshControlProps, ViewStyle } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  Extrapolation,
  interpolate,
  runOnJS,
  useAnimatedReaction,
  useAnimatedStyle,
  useSharedValue,
} from 'react-native-reanimated';
import { IOS_COLORS, useTheme } from '../../core/config/theme';
import { BlurView } from './blur';
import { GlassBackground } from './Glass';
import { ChevronLeftIcon } from './icons';
import { Animated, useCollapsibleHeader } from './motion';
import type { CollapsibleHeaderMotion } from './motion';

// ============================================================
// Khung màn hình dùng chung.
//
// Cả hai phong cách (HIG và Liquid Glass) đi qua đúng những component này:
// nền, header co giãn, thanh điều hướng màn con. Nhờ vậy một màn chỉ cần
// viết một lần là chạy đúng ở cả hai chế độ.
// ============================================================

/** Chiều cao phần thân header khi nở hết và khi đã co lại (chưa tính safe area). */
const HEADER_EXPANDED = 88;
const HEADER_COLLAPSED = 46;
/** 34px -> 19px: tỉ lệ thu nhỏ của tiêu đề lớn khi cuộn. */
const TITLE_SCALE = 0.56;

export function ScreenContainer({
  children,
  className = '',
}: {
  children: React.ReactNode;
  className?: string;
}) {
  const { isGlass } = useTheme();

  return (
    <View className={['flex-1', isGlass ? 'bg-glass-deep' : 'bg-ios-bg', className].join(' ')}>
      <StatusBar style={isGlass ? 'light' : 'dark'} />
      {isGlass && <GlassBackground />}
      {children}
    </View>
  );
}

/**
 * Tiêu đề lớn kiểu iOS biết co lại và tự ẩn theo hướng cuộn.
 *
 * - vuốt lên: dòng ngày tháng và cụm nút mờ đi, tiêu đề thu nhỏ, rồi cả thanh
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
  const { isGlass } = useTheme();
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
      insets.top + interpolate(collapse.value, [0, 1], [HEADER_EXPANDED, HEADER_COLLAPSED]),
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
        { translateY: -collapse.value * 24 },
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
        <BlurView
          intensity={isGlass ? 55 : 70}
          tint={isGlass ? 'dark' : 'light'}
          className="h-full w-full"
        >
          {/* Lớp phủ cố ý nhạt: chỉ đủ tách chữ khỏi nội dung trôi bên dưới. */}
          <View className={isGlass ? 'h-full w-full bg-black/15' : 'h-full w-full bg-ios-bg/60'} />
        </BlurView>
        <View
          className={[
            'absolute bottom-0 left-0 right-0 h-[0.5px]',
            isGlass ? 'bg-white/10' : 'bg-ios-separator',
          ].join(' ')}
        />
      </Animated.View>

      <View pointerEvents="box-none" style={{ paddingTop: insets.top }} className="px-5">
        <View pointerEvents="box-none" className="h-[26px] flex-row items-center justify-between">
          {!!eyebrow && (
            <Animated.View style={[{ flex: 1 }, eyebrowStyle]}>
              <Text
                numberOfLines={1}
                className={[
                  'text-[12.5px] font-semibold tracking-tight',
                  isGlass ? 'text-white/55' : 'text-ios-secondary',
                ].join(' ')}
              >
                {eyebrow}
              </Text>
            </Animated.View>
          )}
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
          style={[{ marginTop: 6, alignSelf: 'flex-start' }, titleStyle]}
          onLayout={(event) => {
            titleWidth.value = event.nativeEvent.layout.width;
          }}
        >
          <Text
            numberOfLines={1}
            className={[
              'text-[34px] font-bold leading-[40px] tracking-tighter',
              isGlass ? 'text-white' : 'text-ios-label',
            ].join(' ')}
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
  return insets.top + HEADER_EXPANDED + 4;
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
  /** Chừa chỗ cho thanh tab nổi ở đáy. */
  bottomInset = 132,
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
        contentContainerStyle={[{ paddingTop, paddingBottom: bottomInset }, contentStyle]}
      >
        {children}
      </Animated.ScrollView>
    </ScreenContainer>
  );
}

/** Thanh tiêu đề có nút quay lại, dùng cho màn con (Cài đặt, Xe của tôi…). */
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
  const { isGlass } = useTheme();
  const onDark = isGlass;

  return (
    <View
      style={{ paddingTop: insets.top + 6 }}
      className={[
        'z-20 px-4 pb-3',
        transparent
          ? ''
          : onDark
            ? 'border-b-[0.5px] border-white/10'
            : 'border-b-[0.5px] border-ios-separator bg-ios-bg',
      ].join(' ')}
    >
      <View className="min-h-[36px] flex-row items-center gap-2">
        {!!onBack && (
          <Pressable
            onPress={onBack}
            hitSlop={12}
            className={[
              '-ml-1 h-9 w-9 items-center justify-center rounded-full active:opacity-50',
              onDark ? 'border-[0.5px] border-white/20 bg-white/10' : '',
            ].join(' ')}
          >
            <ChevronLeftIcon size={20} color={onDark ? '#ffffff' : IOS_COLORS.label} />
          </Pressable>
        )}
        <View className="min-w-0 flex-1">
          <Text
            numberOfLines={1}
            className={[
              'text-[20px] font-bold tracking-tight',
              onDark ? 'text-white' : 'text-ios-label',
            ].join(' ')}
          >
            {title}
          </Text>
          {!!subtitle && (
            <Text
              numberOfLines={1}
              className={[
                'mt-[1px] text-[12.5px]',
                onDark ? 'text-white/55' : 'text-ios-secondary',
              ].join(' ')}
            >
              {subtitle}
            </Text>
          )}
        </View>
        {right}
      </View>
    </View>
  );
}

/** Nút tròn nhỏ trên header (chuông thông báo, cài đặt…). */
export function HeaderIconButton({
  children,
  onPress,
  badge = false,
  /** Số chưa đọc; > 0 thì thay chấm đỏ bằng con số. */
  count,
}: {
  children: React.ReactNode;
  onPress?: () => void;
  badge?: boolean;
  count?: number;
}) {
  const { isGlass } = useTheme();
  const scale = useSharedValue(1);

  const animatedStyle = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }));

  const handlePressIn = useCallback(() => {
    scale.value = 0.86;
  }, [scale]);
  const handlePressOut = useCallback(() => {
    scale.value = 1;
  }, [scale]);

  const showCount = typeof count === 'number' && count > 0;

  return (
    <Animated.View style={animatedStyle}>
      <Pressable
        onPress={onPress}
        onPressIn={handlePressIn}
        onPressOut={handlePressOut}
        hitSlop={10}
        className={[
          'h-[34px] w-[34px] items-center justify-center rounded-full',
          isGlass ? 'border-[0.5px] border-white/25 bg-white/[0.14]' : 'bg-black/[0.05]',
        ].join(' ')}
      >
        {children}
        {(badge || showCount) && (
          <View
            className={[
              'absolute -right-[2px] -top-[2px] items-center justify-center rounded-full border-[1.5px] bg-ios-red',
              showCount ? 'h-[16px] min-w-[16px] px-[3px]' : 'h-[9px] w-[9px]',
              isGlass ? 'border-glass-deep' : 'border-ios-bg',
            ].join(' ')}
          >
            {showCount && (
              <Text className="text-[9.5px] font-bold leading-[11px] text-white">
                {count > 9 ? '9+' : count}
              </Text>
            )}
          </View>
        )}
      </Pressable>
    </Animated.View>
  );
}

/** Khối rỗng khi danh sách chưa có dữ liệu. */
export function EmptyState({
  icon,
  title,
  description,
  action,
  onDark,
}: {
  icon?: React.ReactNode;
  title: string;
  description?: string;
  action?: React.ReactNode;
  onDark?: boolean;
}) {
  const { isGlass } = useTheme();
  const dark = onDark ?? isGlass;

  return (
    <View className="items-center px-8 py-12">
      {!!icon && (
        <View
          className={[
            'mb-4 h-16 w-16 items-center justify-center rounded-full',
            dark ? 'border-[0.5px] border-white/20 bg-white/10' : 'bg-primary/10',
          ].join(' ')}
        >
          {icon}
        </View>
      )}
      <Text
        className={[
          'text-center text-[17px] font-semibold tracking-tight',
          dark ? 'text-white' : 'text-ios-label',
        ].join(' ')}
      >
        {title}
      </Text>
      {!!description && (
        <Text
          className={[
            'mt-[6px] text-center text-[14px] leading-[19px]',
            dark ? 'text-white/60' : 'text-ios-secondary',
          ].join(' ')}
        >
          {description}
        </Text>
      )}
      {!!action && <View className="mt-5 w-full">{action}</View>}
    </View>
  );
}
