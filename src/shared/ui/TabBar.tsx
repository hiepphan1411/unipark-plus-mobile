import React from 'react';
import { Pressable, Text, View } from 'react-native';
import { BlurView } from './blur';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { BottomTabBarProps } from '@react-navigation/bottom-tabs';
import { IOS_COLORS, useTheme } from '../../core/config/theme';
import { useTranslation } from '../../core/config/i18n';
import type { IconProps } from './icons';
import { ClockIcon, HomeIcon, QrIcon, ShieldIcon, WalletIcon } from './icons';

// ============================================================
// Thanh tab nổi, có nút quét mã ở giữa.
// Hai biến thể dùng chung một bố cục: bản kính tối cho Liquid Glass,
// bản sáng cho HIG – nhờ vậy đổi phong cách không đổi thói quen bấm.
// ============================================================

type TabIcon = (props: IconProps) => React.ReactElement;

const TAB_ICONS: Record<string, TabIcon> = {
  Home: HomeIcon,
  ParkingHistory: ClockIcon,
  Wallet: WalletIcon,
  Reputation: ShieldIcon,
};

const TAB_LABEL_KEYS: Record<string, string> = {
  Home: 'tabs.home',
  ParkingHistory: 'tabs.history',
  Wallet: 'tabs.wallet',
  Reputation: 'tabs.reputation',
};

export function AppTabBar({ state, navigation, onScan }: BottomTabBarProps & { onScan?: () => void }) {
  const insets = useSafeAreaInsets();
  const { palette, isGlass } = useTheme();
  const { t } = useTranslation();

  const routes = state.routes.filter((route) => route.name in TAB_ICONS);
  const activeName = state.routes[state.index]?.name;
  const half = Math.ceil(routes.length / 2);

  const renderTab = (route: (typeof routes)[number]) => {
    const Icon = TAB_ICONS[route.name];
    const isActive = activeName === route.name;

    const color = isGlass
      ? isActive
        ? '#ffffff'
        : 'rgba(255,255,255,0.55)'
      : isActive
        ? palette.primary
        : IOS_COLORS.secondary;

    return (
      <Pressable
        key={route.key}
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
        className="flex-1 items-center gap-[3px] active:opacity-70"
      >
        <Icon size={23} color={color} />
        <Text
          style={{ color }}
          numberOfLines={1}
          className={['text-[9.5px] tracking-tight', isActive ? 'font-bold' : 'font-semibold'].join(
            ' '
          )}
        >
          {t(TAB_LABEL_KEYS[route.name])}
        </Text>
      </Pressable>
    );
  };

  return (
    <View
      style={{
        bottom: Math.max(insets.bottom, 18) + 8,
        shadowColor: '#000',
        shadowOpacity: isGlass ? 0.45 : 0.12,
        shadowRadius: 24,
        shadowOffset: { width: 0, height: 14 },
        elevation: 14,
      }}
      className="absolute left-[14px] right-[14px] z-40 h-[66px]"
    >
      <View
        className={[
          'h-full w-full overflow-hidden rounded-[33px] border-[0.5px]',
          isGlass ? 'border-white/35' : 'border-black/[0.06]',
        ].join(' ')}
      >
        <BlurView intensity={isGlass ? 45 : 60} tint="light" className="h-full w-full">
          <View
            className={[
              'h-full w-full flex-row items-center',
              isGlass ? 'bg-white/10' : 'bg-white/85',
            ].join(' ')}
          >
            {isGlass && (
              <View pointerEvents="none" className="absolute left-0 right-0 top-0 h-[1px] bg-white/50" />
            )}
            {routes.slice(0, half).map(renderTab)}
            <View className="w-[74px]" />
            {routes.slice(half).map(renderTab)}
          </View>
        </BlurView>
      </View>

      {/* nút quét mã ở giữa */}
      <Pressable
        onPress={onScan}
        accessibilityRole="button"
        style={{
          shadowColor: '#000',
          shadowOpacity: isGlass ? 0.45 : 0.22,
          shadowRadius: 16,
          shadowOffset: { width: 0, height: 10 },
          elevation: 16,
        }}
        className={[
          'absolute -top-[14px] left-1/2 -ml-[29px] h-[58px] w-[58px] items-center justify-center overflow-hidden rounded-full border-[0.5px] active:opacity-90',
          isGlass ? 'border-white/70' : 'border-black/[0.06]',
        ].join(' ')}
      >
        {isGlass ? (
          <>
            <LinearGradient
              colors={['#ffffff', palette.primaryLight]}
              start={{ x: 0.2, y: 0 }}
              end={{ x: 0.8, y: 1 }}
              style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 }}
            />
            <QrIcon size={26} color={palette.glassDeep} strokeWidth={2.1} />
          </>
        ) : (
          <>
            <View className="absolute bottom-0 left-0 right-0 top-0 bg-primary" />
            <QrIcon size={26} color={palette.onPrimary} strokeWidth={2.1} />
          </>
        )}
      </Pressable>
    </View>
  );
}
