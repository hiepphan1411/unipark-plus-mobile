import React from 'react';
import { View } from 'react-native';
import { LinearTransition } from 'react-native-reanimated';
import { useTranslation } from '../../../../core/config/i18n';
import { useSettingsStore, useTheme } from '../../../../core/config/theme';
import type { TabKey } from '../../../../core/config/tabs';
import { MAX_QUICK_TABS, TAB_CATALOG, findTab } from '../../../../core/config/tabs';
import type { IconProps } from '../../../../shared/ui';
import {
  Animated,
  ArrowDownIcon,
  ArrowUpIcon,
  BikeIcon,
  ClockIcon,
  Group,
  GroupTitle,
  HomeIcon,
  MinusCircleIcon,
  PlusCircleIcon,
  PressableScale,
  Separator,
  ShieldIcon,
  Text,
  TextButton,
  UserIcon,
  WalletIcon,
} from '../../../../shared/ui';

// ============================================================
// Sắp xếp menu truy cập nhanh ở thanh dưới.
//
// Trang chủ bị khoá ở ô đầu tiên (là điểm neo của cả app) nên chỉ hiện chữ "Cố định",
// không có nút di chuyển hay gỡ. Các ô còn lại đổi chỗ bằng hai mũi tên - cách
// này chạy chắc trên mọi thiết bị hơn là kéo thả, và vẫn mượt nhờ hoạt ảnh
// chuyển chỗ của Reanimated.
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

export function QuickAccessEditor() {
  const { t } = useTranslation();
  const { palette, ios } = useTheme();
  const { tabs, addTab, removeTab, moveTab, resetTabs } = useSettingsStore();

  const available = TAB_CATALOG.filter(
    (item) => !item.locked && !tabs.includes(item.key)
  );
  const isFull = tabs.length >= MAX_QUICK_TABS;

  const renderIcon = (iconKey: string, color: string) => {
    const Icon = TAB_ICONS[iconKey] ?? HomeIcon;
    return <Icon size={22} color={color} strokeWidth={1.8} />;
  };

  return (
    <View>
      <GroupTitle>
        {t('settings.quickAccess.currentTitle', { count: tabs.length, max: MAX_QUICK_TABS })}
      </GroupTitle>

      <Group>
        {tabs.map((key, index) => {
          const definition = findTab(key);
          if (!definition) {
            return null;
          }

          const isLocked = !!definition.locked;
          const canMoveUp = !isLocked && index > 1;
          const canMoveDown = !isLocked && index < tabs.length - 1;

          return (
            <Animated.View key={key} layout={LinearTransition.springify().damping(20)}>
              <View className="min-h-[52px] flex-row items-center gap-3 px-4 py-[10px]">
                <View className="w-[26px] items-center">
                  {renderIcon(definition.iconKey, palette.primary)}
                </View>

                <Text
                  numberOfLines={1}
                  className="min-w-0 flex-1 text-[16.5px] tracking-tight text-ios-label"
                >
                  {t(definition.labelKey)}
                </Text>

                {isLocked ? (
                  <Text className="text-[14px] text-ios-secondary">
                    {t('settings.quickAccess.locked')}
                  </Text>
                ) : (
                  <View className="flex-row items-center gap-1">
                    <StepButton
                      disabled={!canMoveUp}
                      accessibilityLabel={t('settings.quickAccess.moveUp')}
                      onPress={() => moveTab(key, -1)}
                    >
                      <ArrowUpIcon size={15} color={ios.label} strokeWidth={2.2} />
                    </StepButton>
                    <StepButton
                      disabled={!canMoveDown}
                      accessibilityLabel={t('settings.quickAccess.moveDown')}
                      onPress={() => moveTab(key, 1)}
                    >
                      <ArrowDownIcon size={15} color={ios.label} strokeWidth={2.2} />
                    </StepButton>
                    <StepButton
                      accessibilityLabel={t('settings.quickAccess.remove')}
                      onPress={() => removeTab(key)}
                    >
                      <MinusCircleIcon size={20} color={ios.red} strokeWidth={2} />
                    </StepButton>
                  </View>
                )}
              </View>
              {index < tabs.length - 1 && <Separator inset={54} />}
            </Animated.View>
          );
        })}
      </Group>
      <Text className="mx-4 mt-2 text-[13px] leading-[18px] text-ios-secondary">
        {isFull && available.length > 0
          ? t('settings.quickAccess.full', { max: MAX_QUICK_TABS })
          : t('settings.quickAccess.desc', { max: MAX_QUICK_TABS })}
      </Text>

      {available.length > 0 && (
        <>
          <GroupTitle>{t('settings.quickAccess.availableTitle')}</GroupTitle>
          <Group>
            {available.map((definition, index) => (
              <Animated.View
                key={definition.key}
                layout={LinearTransition.springify().damping(20)}
              >
                <PressableScale
                  onPress={() => addTab(definition.key as TabKey)}
                  disabled={isFull}
                  scaleTo={0.99}
                  dimTo={0.7}
                  className="active:bg-ios-ink/[0.05]"
                >
                  <View
                    className={[
                      'min-h-[52px] flex-row items-center gap-3 px-4 py-[10px]',
                      isFull ? 'opacity-40' : '',
                    ].join(' ')}
                  >
                    <View className="w-[26px] items-center">
                      {renderIcon(definition.iconKey, ios.secondary)}
                    </View>
                    <View className="min-w-0 flex-1">
                      <Text
                        numberOfLines={1}
                        className="text-[16.5px] tracking-tight text-ios-label"
                      >
                        {t(definition.labelKey)}
                      </Text>
                      <Text numberOfLines={1} className="mt-[1px] text-[13px] text-ios-secondary">
                        {t(definition.descriptionKey)}
                      </Text>
                    </View>
                    <PlusCircleIcon size={22} color={ios.green} strokeWidth={2} />
                  </View>
                </PressableScale>
                {index < available.length - 1 && <Separator inset={54} />}
              </Animated.View>
            ))}
          </Group>
        </>
      )}

      <View className="mt-3 items-center">
        <TextButton title={t('settings.quickAccess.reset')} onPress={resetTabs} />
      </View>
    </View>
  );
}

/** Nút tròn nhỏ điều khiển thứ tự; mờ đi khi không còn chỗ để di chuyển. */
function StepButton({
  children,
  onPress,
  disabled = false,
  accessibilityLabel,
}: {
  children: React.ReactNode;
  onPress: () => void;
  disabled?: boolean;
  accessibilityLabel: string;
}) {
  return (
    <PressableScale
      onPress={onPress}
      disabled={disabled}
      scaleTo={0.86}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      className={[
        'h-[32px] w-[32px] items-center justify-center rounded-full',
        disabled ? 'opacity-25' : '',
      ].join(' ')}
    >
      {children}
    </PressableScale>
  );
}
