import React, { useEffect, useRef, useState } from 'react';
import { Platform, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';
import type { BottomTabBarProps } from '@react-navigation/bottom-tabs';
import { useDisplaySizes, useSettingsStore, useTheme } from '../../core/config/theme';
import { useTranslation } from '../../core/config/i18n';
import { findTab } from '../../core/config/tabs';
import type { TabKey } from '../../core/config/tabs';
import { GlassSurface } from './Glass';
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
import { Text } from './Text';

// ============================================================
// Thanh tab nổi kiểu iOS 26: một viên kính chứa các tab, bên phải là nút tròn riêng
// để quét NFC (giống nút Tìm kiếm tách riêng của các app hệ thống). Không truyền onScan
// (máy không có NFC) thì không có nút này, viên tab giãn hết chiều ngang.
//
// Danh sách tab do người dùng tự sắp xếp trong Cài đặt nên thanh này không
// gắn cứng tên màn: nó đọc route thật của navigator rồi tra icon/nhãn theo
// danh mục. Viên sáng phía sau tab đang mở chạy bằng lò xo.
//
// Nút NFC chỉ dùng một màu nhấn đặc - không gradient, không quầng sáng.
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

/** Chiều cao thanh ở cỡ hiển thị "Vừa" - nhân theo hệ số thành phần. */
const BAR_HEIGHT = 62;
/** Khoảng chừa dưới vùng cuộn ở cỡ "Vừa" để nội dung cuối không nằm dưới thanh tab nổi. */
const TAB_BAR_CLEARANCE = 132;

/** Khoảng chừa dưới vùng cuộn, giãn theo chiều cao thanh tab của cỡ hiển thị đang chọn. */
export function useTabBarClearance(): number {
  const { component } = useDisplaySizes();
  return Math.round(TAB_BAR_CLEARANCE + BAR_HEIGHT * (component - 1));
}
/** Khoảng hở giữa viên tab và nút NFC. */
const ACTION_GAP = 10;
/** Viên sáng của tab đang chọn thụt vào so với mép ô. */
const INDICATOR_INSET = 4;

export function AppTabBar({
  state,
  navigation,
  onScan,
}: BottomTabBarProps & { onScan?: () => void }) {
  const insets = useSafeAreaInsets();
  const { palette, ios } = useTheme();
  const { component } = useDisplaySizes();
  const barHeight = Math.round(BAR_HEIGHT * component);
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

  const [rowWidth, setRowWidth] = useState(0);
  const slotWidth = routes.length > 0 ? rowWidth / routes.length : 0;

  const indicatorX = useSharedValue(0);
  const hasPositioned = useRef(false);

  useEffect(() => {
    if (slotWidth <= 0 || activeIndex < 0) {
      return;
    }
    const target = activeIndex * slotWidth + INDICATOR_INSET;
    if (hasPositioned.current) {
      indicatorX.value = withSpring(target, IOS_SPRING);
    } else {
      // Lần đầu đặt đúng chỗ luôn, nếu không viên sáng sẽ bay từ mép trái vào.
      indicatorX.value = target;
      hasPositioned.current = true;
    }
  }, [activeIndex, slotWidth, indicatorX]);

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
    // iOS 26: tab thường dùng màu chữ chính, chỉ tab đang mở mới mang màu nhấn.
    const color = isActive ? palette.primary : ios.label;

    return (
      <PressableScale
        key={route.key}
        grow
        scaleTo={0.88}
        dimTo={1}
        accessibilityRole="button"
        accessibilityLabel={t(definition.labelKey)}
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
        className="h-full items-center justify-center gap-[2px]"
      >
        <Icon size={23} color={color} strokeWidth={isActive ? 2.2 : 1.8} />
        <Text
          style={{ color }}
          numberOfLines={1}
          className="text-[10px] font-semibold tracking-tight"
        >
          {t(definition.labelKey)}
        </Text>
      </PressableScale>
    );
  };

  return (
    <View
      pointerEvents="box-none"
      style={{ bottom: Math.max(insets.bottom - 6, 12), height: barHeight }}
      className="absolute left-4 right-4 z-40 flex-row"
    >
      <GlassSurface radius={barHeight / 2} className="flex-1">
        <View
          onLayout={(event) => setRowWidth(event.nativeEvent.layout.width - 8)}
          className="flex-1 flex-row px-1"
        >
          {slotWidth > 0 && activeIndex >= 0 && (
            <Animated.View
              pointerEvents="none"
              style={[
                {
                  position: 'absolute',
                  left: 4,
                  top: INDICATOR_INSET,
                  bottom: INDICATOR_INSET,
                  width: slotWidth - INDICATOR_INSET * 2,
                  borderRadius: (barHeight - INDICATOR_INSET * 2) / 2,
                  backgroundColor: ios.fill,
                },
                indicatorStyle,
              ]}
            />
          )}
          {routes.map(renderTab)}
        </View>
      </GlassSurface>

      {onScan && (
        <PressableScale
          onPress={onScan}
          scaleTo={0.9}
          accessibilityRole="button"
          accessibilityLabel={t('tabs.scan')}
          style={{
            marginLeft: ACTION_GAP,
            ...(Platform.OS === 'ios'
              ? {
                  shadowColor: '#000',
                  shadowOpacity: 0.16,
                  shadowRadius: 14,
                  shadowOffset: { width: 0, height: 6 },
                }
              : null),
          }}
        >
          <View
            style={{ width: barHeight, height: barHeight, borderRadius: barHeight / 2 }}
            className="items-center justify-center bg-primary"
          >
            <NfcIcon size={27} color={palette.onPrimary} strokeWidth={2.2} />
          </View>
        </PressableScale>
      )}
    </View>
  );
}
