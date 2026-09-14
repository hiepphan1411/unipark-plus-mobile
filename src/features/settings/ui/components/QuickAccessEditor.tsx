import React from 'react';
import { Text, View } from 'react-native';
import { LinearTransition } from 'react-native-reanimated';
import { useTranslation } from '../../../../core/config/i18n';
import { IOS_COLORS, useSettingsStore, useTheme } from '../../../../core/config/theme';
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
  HomeIcon,
  LockIcon,
  MinusCircleIcon,
  PlusCircleIcon,
  PressableScale,
  Separator,
  ShieldIcon,
  UserIcon,
  WalletIcon,
} from '../../../../shared/ui';

// ============================================================
// Sắp xếp menu truy cập nhanh ở thanh dưới.
//
// Trang chủ bị khoá ở ô đầu tiên (là điểm neo của cả app) nên chỉ hiện ổ khoá,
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
  const { palette, isGlass } = useTheme();
  const { tabs, addTab, removeTab, moveTab, resetTabs } = useSettingsStore();

  const available = TAB_CATALOG.filter(
    (item) => !item.locked && !tabs.includes(item.key)
  );
  const isFull = tabs.length >= MAX_QUICK_TABS;

  const renderIcon = (iconKey: string, color: string) => {
    const Icon = TAB_ICONS[iconKey] ?? HomeIcon;
    return <Icon size={18} color={color} strokeWidth={2} />;
  };

  return (
    <View>
      <Text
        className={[
          'mb-[10px] ml-1 text-[13px] leading-[18px]',
          isGlass ? 'text-white/55' : 'text-ios-secondary',
        ].join(' ')}
      >
        {t('settings.quickAccess.desc', { max: MAX_QUICK_TABS })}
      </Text>

      <Text
        className={[
          'mx-1 mb-[8px] text-[12.5px] font-semibold uppercase tracking-[0.6px]',
          isGlass ? 'text-white/50' : 'text-ios-secondary',
        ].join(' ')}
      >
        {t('settings.quickAccess.currentTitle', {
          count: tabs.length,
          max: MAX_QUICK_TABS,
        })}
      </Text>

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
              <View className="flex-row items-center gap-3 px-4 py-[12px]">
                <View
                  className={[
                    'h-[34px] w-[34px] items-center justify-center rounded-[11px]',
                    isGlass ? 'border-[0.5px] border-white/[0.22] bg-white/[0.14]' : 'bg-primary/10',
                  ].join(' ')}
                >
                  {renderIcon(
                    definition.iconKey,
                    isGlass ? palette.primaryLight : palette.primary
                  )}
                </View>

                <View className="min-w-0 flex-1">
                  <View className="flex-row items-center gap-[6px]">
                    <Text
                      numberOfLines={1}
                      className={[
                        'text-[15.5px] font-semibold tracking-tight',
                        isGlass ? 'text-white' : 'text-ios-label',
                      ].join(' ')}
                    >
                      {t(definition.labelKey)}
                    </Text>
                    {isLocked && (
                      <View
                        className={[
                          'flex-row items-center gap-[3px] rounded-[6px] px-[6px] py-[2px]',
                          isGlass ? 'bg-white/15' : 'bg-ios-fill',
                        ].join(' ')}
                      >
                        <LockIcon
                          size={9}
                          color={isGlass ? 'rgba(255,255,255,0.7)' : IOS_COLORS.secondary}
                          strokeWidth={2.4}
                        />
                        <Text
                          className={[
                            'text-[9.5px] font-bold uppercase tracking-[0.4px]',
                            isGlass ? 'text-white/70' : 'text-ios-secondary',
                          ].join(' ')}
                        >
                          {t('settings.quickAccess.locked')}
                        </Text>
                      </View>
                    )}
                  </View>
                  <Text
                    numberOfLines={1}
                    className={[
                      'mt-[1px] text-[12px]',
                      isGlass ? 'text-white/50' : 'text-ios-secondary',
                    ].join(' ')}
                  >
                    {t(definition.descriptionKey)}
                  </Text>
                </View>

                {!isLocked && (
                  <View className="flex-row items-center gap-1">
                    <StepButton
                      disabled={!canMoveUp}
                      accessibilityLabel={t('settings.quickAccess.moveUp')}
                      onPress={() => moveTab(key, -1)}
                    >
                      <ArrowUpIcon
                        size={15}
                        color={isGlass ? '#ffffff' : IOS_COLORS.label}
                        strokeWidth={2.4}
                      />
                    </StepButton>
                    <StepButton
                      disabled={!canMoveDown}
                      accessibilityLabel={t('settings.quickAccess.moveDown')}
                      onPress={() => moveTab(key, 1)}
                    >
                      <ArrowDownIcon
                        size={15}
                        color={isGlass ? '#ffffff' : IOS_COLORS.label}
                        strokeWidth={2.4}
                      />
                    </StepButton>
                    <StepButton
                      accessibilityLabel={t('settings.quickAccess.remove')}
                      onPress={() => removeTab(key)}
                    >
                      <MinusCircleIcon size={17} color={IOS_COLORS.red} strokeWidth={2.1} />
                    </StepButton>
                  </View>
                )}
              </View>
              {index < tabs.length - 1 && <Separator inset={61} />}
            </Animated.View>
          );
        })}
      </Group>

      <Text
        className={[
          'mx-1 mb-[8px] mt-[22px] text-[12.5px] font-semibold uppercase tracking-[0.6px]',
          isGlass ? 'text-white/50' : 'text-ios-secondary',
        ].join(' ')}
      >
        {t('settings.quickAccess.availableTitle')}
      </Text>

      <Group>
        {available.length === 0 ? (
          <View className="px-4 py-[15px]">
            <Text
              className={[
                'text-[13.5px]',
                isGlass ? 'text-white/55' : 'text-ios-secondary',
              ].join(' ')}
            >
              {t('settings.quickAccess.allAdded')}
            </Text>
          </View>
        ) : (
          available.map((definition, index) => (
            <Animated.View
              key={definition.key}
              layout={LinearTransition.springify().damping(20)}
            >
              <PressableScale
                onPress={() => addTab(definition.key as TabKey)}
                disabled={isFull}
                scaleTo={0.99}
                dimTo={0.75}
                className="flex-row items-center gap-3 px-4 py-[12px]"
              >
                <View
                  className={[
                    'h-[34px] w-[34px] items-center justify-center rounded-[11px]',
                    isGlass ? 'bg-white/10' : 'bg-ios-fill',
                    isFull ? 'opacity-45' : '',
                  ].join(' ')}
                >
                  {renderIcon(
                    definition.iconKey,
                    isGlass ? 'rgba(255,255,255,0.75)' : IOS_COLORS.secondary
                  )}
                </View>

                <View className={['min-w-0 flex-1', isFull ? 'opacity-45' : ''].join(' ')}>
                  <Text
                    numberOfLines={1}
                    className={[
                      'text-[15.5px] font-semibold tracking-tight',
                      isGlass ? 'text-white' : 'text-ios-label',
                    ].join(' ')}
                  >
                    {t(definition.labelKey)}
                  </Text>
                  <Text
                    numberOfLines={1}
                    className={[
                      'mt-[1px] text-[12px]',
                      isGlass ? 'text-white/50' : 'text-ios-secondary',
                    ].join(' ')}
                  >
                    {t(definition.descriptionKey)}
                  </Text>
                </View>

                <PlusCircleIcon
                  size={20}
                  color={
                    isFull
                      ? isGlass
                        ? 'rgba(255,255,255,0.3)'
                        : IOS_COLORS.tertiary
                      : isGlass
                        ? palette.primaryLight
                        : palette.primary
                  }
                  strokeWidth={2}
                />
              </PressableScale>
              {index < available.length - 1 && <Separator inset={61} />}
            </Animated.View>
          ))
        )}
      </Group>

      {isFull && available.length > 0 && (
        <Text
          className={[
            'mt-[10px] px-1 text-[12px] leading-[16px]',
            isGlass ? 'text-white/40' : 'text-ios-tertiary',
          ].join(' ')}
        >
          {t('settings.quickAccess.full', { max: MAX_QUICK_TABS })}
        </Text>
      )}

      <PressableScale
        onPress={resetTabs}
        scaleTo={0.97}
        className="mt-4 items-center py-[10px]"
      >
        <Text
          className={[
            'text-[13.5px] font-semibold',
            isGlass ? 'text-primary-light' : 'text-primary',
          ].join(' ')}
        >
          {t('settings.quickAccess.reset')}
        </Text>
      </PressableScale>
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
  const { isGlass } = useTheme();

  return (
    <PressableScale
      onPress={onPress}
      disabled={disabled}
      scaleTo={0.86}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      className={[
        'h-[30px] w-[30px] items-center justify-center rounded-full',
        isGlass ? 'border-[0.5px] border-white/20 bg-white/[0.12]' : 'bg-ios-fill',
        disabled ? 'opacity-30' : '',
      ].join(' ')}
    >
      {children}
    </PressableScale>
  );
}
