import React, { useEffect, useRef, useState } from 'react';
import { Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';
import type { BottomTabBarProps } from '@react-navigation/bottom-tabs';
import { IOS_COLORS, useSettingsStore, useTheme, withAlpha } from '../../core/config/theme';
import { useTranslation } from '../../core/config/i18n';
import { findTab } from '../../core/config/tabs';
import type { TabKey } from '../../core/config/tabs';
import { BlurView } from './blur';
import type { IconProps } from './icons';
import {
  BikeIcon,
  ClockIcon,
  HomeIcon,
  NfcIcon,
  ShieldIcon,
  UserIcon,
  WalletIcon,
} from './icons';
import { Animated, IOS_SPRING, PressableScale } from './motion';

// ============================================================
// Thanh tab nổi, có nút quét NFC ở giữa.
//
// Danh sách tab do người dùng tự sắp xếp trong Cài đặt nên thanh này không
// gắn cứng tên màn: nó đọc route thật của navigator rồi tra icon/nhãn theo
// danh mục. Con trượt nền chạy bằng lò xo sang tab đang mở.
//
// Cách dựng lớp kính (bản Liquid Glass) bám theo thanh tab của iOS:
//   1. vật liệu TỐI trong suốt - icon trắng mới đọc được; dùng vật liệu sáng
//      thì thanh biến thành mảng trắng đục và chữ trắng chìm hẳn;
//   2. viền 1px vẽ bằng gradient, chóa ở mép trên và nhạt dần xuống đáy;
//   3. một vệt sáng mảnh chạy dọc mép trên, mờ dần về hai đầu;
//   4. đáy tối nhẹ để thanh có bề dày;
//   5. ô đang chọn là một "thấu kính" sáng hơn nền, có viền riêng.
// ============================================================

type TabIcon = (props: IconProps) => React.ReactElement;

const TAB_ICONS: Record<string, TabIcon> = {
  home: HomeIcon,
  clock: ClockIcon,
  wallet: WalletIcon,
  shield: ShieldIcon,
  bike: BikeIcon,
  user: UserIcon,
};

/** Bề rộng khoảng trống chừa cho nút NFC ở giữa thanh. */
const CENTER_GAP = 74;
const BAR_RADIUS = 33;
/** Độ dày viền gradient; lớp trong bo nhỏ hơn đúng bằng ngần này. */
const RIM = 1;

export function AppTabBar({
  state,
  navigation,
  onScan,
}: BottomTabBarProps & { onScan?: () => void }) {
  const insets = useSafeAreaInsets();
  const { palette, isGlass } = useTheme();
  const { t } = useTranslation();

  // Navigator khai đủ mọi màn; thanh dưới chỉ hiện đúng những màn người dùng
  // đã chọn, theo đúng thứ tự họ sắp xếp trong Cài đặt.
  const selectedTabs = useSettingsStore((s) => s.tabs);
  const routeByName = new Map(state.routes.map((route) => [route.name, route]));
  const routes = selectedTabs
    .map((key) => routeByName.get(key))
    .filter((route): route is (typeof state.routes)[number] => !!route);
  const activeName = state.routes[state.index]?.name;
  const activeIndex = routes.findIndex((route) => route.name === activeName);
  const half = Math.ceil(routes.length / 2);

  const [rowWidth, setRowWidth] = useState(0);
  const slotWidth = routes.length > 0 ? (rowWidth - CENTER_GAP) / routes.length : 0;

  // Vị trí trái của ô thứ i, có tính khoảng trống của nút NFC ở giữa.
  const slotLeft = (index: number) =>
    index * slotWidth + (index >= half ? CENTER_GAP : 0);

  const indicatorX = useSharedValue(0);
  const hasPositioned = useRef(false);

  useEffect(() => {
    if (slotWidth <= 0 || activeIndex < 0) {
      return;
    }
    const target = slotLeft(activeIndex) + 4;
    if (hasPositioned.current) {
      indicatorX.value = withSpring(target, IOS_SPRING);
    } else {
      // Lần đầu đặt đúng chỗ luôn, nếu không con trượt sẽ bay từ mép trái vào.
      indicatorX.value = target;
      hasPositioned.current = true;
    }
    // slotLeft chỉ phụ thuộc slotWidth và half nên không cần đưa vào deps.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeIndex, slotWidth, half, indicatorX]);

  const indicatorStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: indicatorX.value }],
  }));

  const renderTab = (route: (typeof routes)[number]) => {
    const definition = findTab(route.name as TabKey);
    if (!definition) {
      return null;
    }

    const Icon = TAB_ICONS[definition.iconKey] ?? HomeIcon;
    const isActive = activeName === route.name;

    const color = isGlass
      ? isActive
        ? '#ffffff'
        : 'rgba(255,255,255,0.62)'
      : isActive
        ? palette.primary
        : IOS_COLORS.secondary;

    return (
      <PressableScale
        key={route.key}
        grow
        scaleTo={0.88}
        dimTo={1}
        accessibilityRole="button"
        accessibilityState={isActive ? { selected: true } : {}}
        onPress={() => {
          const event = navigation.emit({
            type: 'tabPress',
            target: route.key,
            canPreventDefault: true,
          });
          if (!isActive && !event.defaultPrevented) {
            navigation.navigate(route.name);
          }
        }}
        className="items-center justify-center gap-[3px] py-[6px]"
      >
        <Icon size={22} color={color} strokeWidth={isActive ? 2.3 : 1.9} />
        <Text
          style={{ color }}
          numberOfLines={1}
          className={[
            'text-[9.5px] tracking-tight',
            isActive ? 'font-bold' : 'font-semibold',
          ].join(' ')}
        >
          {t(definition.labelKey)}
        </Text>
      </PressableScale>
    );
  };

  // Viền gradient: sáng ở mép trên bên trái, nhạt ở đáy - đúng kiểu ánh sáng
  // rọi từ trên xuống một khối kính.
  const rimColors: [string, string, string] = isGlass
    ? ['rgba(255,255,255,0.70)', 'rgba(255,255,255,0.16)', 'rgba(255,255,255,0.34)']
    : ['rgba(255,255,255,0.95)', 'rgba(0,0,0,0.05)', 'rgba(0,0,0,0.08)'];

  const sheenColors: [string, string] = isGlass
    ? ['rgba(255,255,255,0.20)', 'rgba(255,255,255,0.03)']
    : ['rgba(255,255,255,0.75)', 'rgba(255,255,255,0.35)'];

  return (
    <View
      style={{
        bottom: Math.max(insets.bottom, 18) + 8,
        // Bóng nhuốm màu nhấn khiến thanh như đang phát sáng trên nền tối.
        shadowColor: isGlass ? palette.primary : '#000',
        shadowOpacity: isGlass ? 0.55 : 0.14,
        shadowRadius: isGlass ? 30 : 26,
        shadowOffset: { width: 0, height: 16 },
        elevation: 16,
      }}
      className="absolute left-[14px] right-[14px] z-40 h-[66px]"
    >
      <LinearGradient
        colors={rimColors}
        locations={[0, 0.55, 1]}
        start={{ x: 0.1, y: 0 }}
        end={{ x: 0.9, y: 1 }}
        style={{ flex: 1, borderRadius: BAR_RADIUS, padding: RIM }}
      >
        <View
          style={{ borderRadius: BAR_RADIUS - RIM }}
          className="flex-1 overflow-hidden"
        >
          {/*
            Vật liệu tối cho bản kính: nền sau vẫn ánh qua nhưng icon trắng
            luôn đủ tương phản. Android chưa bật blur thật (cần prop blurTarget
            của expo-blur 57) nên rơi về lớp phủ đặc - vẻ kính vẫn còn nhờ các
            lớp chóa và viền gradient nằm bên trên.
          */}
          <BlurView
            intensity={isGlass ? 90 : 70}
            tint={isGlass ? 'systemUltraThinMaterialDark' : 'light'}
            className="h-full w-full"
          >
            <View
              onLayout={(event) => setRowWidth(event.nativeEvent.layout.width)}
              className={[
                'h-full w-full flex-row items-center',
                isGlass ? '' : 'bg-white/80',
              ].join(' ')}
            >
              <LinearGradient
                pointerEvents="none"
                colors={sheenColors}
                start={{ x: 0.15, y: 0 }}
                end={{ x: 0.85, y: 1 }}
                style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 }}
              />

              {/* vệt chóa mảnh chạy dọc mép trên, mờ dần về hai đầu */}
              <LinearGradient
                pointerEvents="none"
                colors={[
                  'rgba(255,255,255,0)',
                  isGlass ? 'rgba(255,255,255,0.85)' : 'rgba(255,255,255,1)',
                  'rgba(255,255,255,0)',
                ]}
                start={{ x: 0, y: 0.5 }}
                end={{ x: 1, y: 0.5 }}
                style={{ position: 'absolute', top: 0, left: 26, right: 26, height: 1 }}
              />

              {/* đáy tối nhẹ tạo cảm giác khối kính có bề dày */}
              <LinearGradient
                pointerEvents="none"
                colors={['rgba(0,0,0,0)', isGlass ? 'rgba(0,0,0,0.22)' : 'rgba(0,0,0,0.05)']}
                start={{ x: 0.5, y: 0 }}
                end={{ x: 0.5, y: 1 }}
                style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: 20 }}
              />

              {slotWidth > 0 && activeIndex >= 0 && (
                <Animated.View
                  pointerEvents="none"
                  style={[
                    {
                      position: 'absolute',
                      left: 0,
                      top: 6,
                      bottom: 6,
                      width: slotWidth - 8,
                      borderRadius: 22,
                      borderWidth: isGlass ? 0.5 : 0,
                      borderColor: 'rgba(255,255,255,0.45)',
                      backgroundColor: isGlass
                        ? 'rgba(255,255,255,0.22)'
                        : withAlpha(palette.primary, 0.1),
                    },
                    indicatorStyle,
                  ]}
                />
              )}

              {routes.slice(0, half).map(renderTab)}
              <View style={{ width: CENTER_GAP }} />
              {routes.slice(half).map(renderTab)}
            </View>
          </BlurView>
        </View>
      </LinearGradient>

      {/* Nút quét NFC ở giữa - một thấu kính sáng nổi hẳn khỏi thanh */}
      <PressableScale
        onPress={onScan}
        scaleTo={0.9}
        accessibilityRole="button"
        style={{
          position: 'absolute',
          top: -14,
          left: '50%',
          marginLeft: -29,
          shadowColor: isGlass ? palette.primaryLight : palette.primary,
          shadowOpacity: isGlass ? 0.7 : 0.35,
          shadowRadius: 18,
          shadowOffset: { width: 0, height: 8 },
          elevation: 18,
        }}
        className={[
          'h-[58px] w-[58px] items-center justify-center overflow-hidden rounded-full border',
          isGlass ? 'border-white/80' : 'border-black/[0.06]',
        ].join(' ')}
      >
        <LinearGradient
          colors={
            isGlass
              ? ['#ffffff', palette.primaryLight, palette.primary]
              : [palette.primary, palette.primaryDark]
          }
          locations={isGlass ? [0, 0.55, 1] : [0, 1]}
          start={{ x: 0.25, y: 0 }}
          end={{ x: 0.75, y: 1 }}
          style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 }}
        />
        {/* chóa nửa trên, giống mặt cong bắt sáng của nút iOS */}
        <LinearGradient
          pointerEvents="none"
          colors={['rgba(255,255,255,0.75)', 'rgba(255,255,255,0)']}
          start={{ x: 0.5, y: 0 }}
          end={{ x: 0.5, y: 1 }}
          style={{ position: 'absolute', top: 0, left: 0, right: 0, height: 28 }}
        />
        <NfcIcon
          size={27}
          color={isGlass ? palette.glassDeep : palette.onPrimary}
          strokeWidth={2.2}
        />
      </PressableScale>
    </View>
  );
}
