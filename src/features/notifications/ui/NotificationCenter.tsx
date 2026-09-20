import React, { useEffect, useMemo, useState } from 'react';
import { Modal, Pressable, ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  runOnJS,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { formatCurrency, useTranslation } from '../../../core/config/i18n';
import { IOS_COLORS, useTheme } from '../../../core/config/theme';
import type { Language } from '../../../core/config/i18n';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { notificationApi } from '../api/notification.api';
import { useAuthStore } from '../../../shared/store/auth.store';
import {
  Animated,
  BellIcon,
  BlurView,
  CardIcon,
  CheckIcon,
  CloseIcon,
  IOS_SPRING,
  InboxIcon,
  InfoIcon,
  PressableScale,
  Segmented,
  TIMING_FAST,
  WalletIcon,
  WarnIcon,
  ArrowDownLeftIcon,
} from '../../../shared/ui';
import type { AppNotification, NotificationTone } from '../libs/notifications.demo';

// ============================================================
// Trung tâm thông báo: bảng nổi thả xuống từ nút chuông trên header.
//
// Bảng trượt xuống bằng lò xo và co về phía nút chuông khi đóng, nên người
// dùng thấy rõ nó "đến từ" cái chuông vừa bấm.
// ============================================================

const TONE_COLOR: Record<NotificationTone, keyof typeof IOS_COLORS> = {
  info: 'blue',
  success: 'green',
  warning: 'orange',
  danger: 'red',
};

function NotificationIcon({ kind, color }: { kind: AppNotification['kind']; color: string }) {
  switch (kind) {
    case 'gateIn':
      return <ArrowDownLeftIcon size={17} color={color} strokeWidth={2.2} />;
    case 'lowBalance':
    case 'topupSuccess':
      return <WalletIcon size={17} color={color} strokeWidth={2} />;
    case 'packageExpiring':
      return <CardIcon size={17} color={color} strokeWidth={2} />;
    case 'violation':
      return <WarnIcon size={17} color={color} strokeWidth={2.1} />;
    default:
      return <InfoIcon size={17} color={color} strokeWidth={2} />;
  }
}

/** "4" -> "4 phút trước"; đủ dùng cho dữ liệu mẫu chưa có mốc thời gian thật. */
function relativeLabel(
  minutesAgo: number,
  t: (key: string, params?: Record<string, string | number>) => string
): string {
  if (minutesAgo < 1) {
    return t('home.notifications.justNow');
  }
  if (minutesAgo < 60) {
    return t('home.notifications.minutesAgo', { count: minutesAgo });
  }
  if (minutesAgo < 60 * 24) {
    return t('home.notifications.hoursAgo', { count: Math.round(minutesAgo / 60) });
  }
  return t('home.notifications.daysAgo', { count: Math.round(minutesAgo / (60 * 24)) });
}

function buildParams(
  item: AppNotification,
  language: Language
): Record<string, string | number> {
  const money = Object.entries(item.moneyParams ?? {}).reduce<Record<string, string>>(
    (acc, [key, value]) => {
      acc[key] = formatCurrency(value, language);
      return acc;
    },
    {}
  );
  return { ...item.textParams, ...money };
}

export function NotificationCenter({
  visible,
  onClose,
  items,
  onMarkAllRead,
  onToggleRead,
}: {
  visible: boolean;
  onClose: () => void;
  items: AppNotification[];
  onMarkAllRead: () => void;
  onToggleRead: (id: string) => void;
}) {
  const { t, language } = useTranslation();
  const { isGlass, palette } = useTheme();
  const insets = useSafeAreaInsets();

  const [mounted, setMounted] = useState(visible);
  const [filter, setFilter] = useState<'all' | 'unread'>('unread');
  const progress = useSharedValue(0);

  useEffect(() => {
    if (visible) {
      setMounted(true);
      progress.value = withSpring(1, IOS_SPRING);
      return;
    }
    progress.value = withTiming(0, TIMING_FAST, (finished) => {
      if (finished) {
        runOnJS(setMounted)(false);
      }
    });
  }, [visible, progress]);

  const backdropStyle = useAnimatedStyle(() => ({ opacity: progress.value }));

  const panelStyle = useAnimatedStyle(() => ({
    opacity: progress.value,
    transform: [
      { translateY: (1 - progress.value) * -24 },
      { scale: 0.92 + progress.value * 0.08 },
    ],
  }));

  const unreadCount = items.filter((item) => !item.read).length;
  const visibleItems = useMemo(
    () => (filter === 'unread' ? items.filter((item) => !item.read) : items),
    [filter, items]
  );

  if (!mounted) {
    return null;
  }

  return (
    <Modal visible transparent animationType="none" onRequestClose={onClose} statusBarTranslucent>
      <Animated.View
        style={[{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 }, backdropStyle]}
      >
        <Pressable className="flex-1 bg-black/40" onPress={onClose} />
      </Animated.View>

      <Animated.View
        style={[
          {
            position: 'absolute',
            top: insets.top + 52,
            left: 14,
            right: 14,
            maxHeight: '74%',
            // Điểm neo ở góc trên phải để bảng "bung ra" từ phía nút chuông.
            transformOrigin: 'top right',
            shadowColor: '#000',
            shadowOpacity: 0.35,
            shadowRadius: 30,
            shadowOffset: { width: 0, height: 18 },
            elevation: 24,
            overflow: 'hidden',
            borderRadius: 26,
          },
          panelStyle,
        ]}
      >
        <BlurView
          intensity={isGlass ? 80 : 40}
          tint={isGlass ? 'dark' : 'light'}
          className="w-full"
        >
          <View
            className={[
              'w-full border-[0.5px] px-4 pb-3 pt-4',
              isGlass ? 'border-white/20 bg-glass-base/75' : 'border-black/[0.05] bg-white/95',
            ].join(' ')}
          >
            <View className="flex-row items-center gap-3">
              <View
                className={[
                  'h-9 w-9 items-center justify-center rounded-[12px]',
                  isGlass ? 'border-[0.5px] border-white/25 bg-white/15' : 'bg-primary/10',
                ].join(' ')}
              >
                <BellIcon
                  size={19}
                  color={isGlass ? palette.primaryLight : palette.primary}
                  strokeWidth={2}
                />
              </View>
              <View className="min-w-0 flex-1">
                <Text
                  className={[
                    'text-[18px] font-bold tracking-tight',
                    isGlass ? 'text-white' : 'text-ios-label',
                  ].join(' ')}
                >
                  {t('home.notifications.title')}
                </Text>
                <Text
                  numberOfLines={1}
                  className={[
                    'mt-[1px] text-[12px]',
                    isGlass ? 'text-white/55' : 'text-ios-secondary',
                  ].join(' ')}
                >
                  {unreadCount > 0
                    ? t('home.notifications.subtitle', { count: unreadCount })
                    : t('home.notifications.allRead')}
                </Text>
              </View>
              <Pressable
                onPress={onClose}
                hitSlop={10}
                className={[
                  'h-8 w-8 items-center justify-center rounded-full active:opacity-60',
                  isGlass ? 'border-[0.5px] border-white/20 bg-white/10' : 'bg-ios-fill',
                ].join(' ')}
              >
                <CloseIcon size={14} color={isGlass ? '#ffffff' : IOS_COLORS.secondary} />
              </Pressable>
            </View>

            <View className="mt-[14px] flex-row items-center gap-2">
              <View className="flex-1">
                <Segmented
                  options={[
                    { value: 'all', label: t('home.notifications.filterAll'), count: items.length },
                    {
                      value: 'unread',
                      label: t('home.notifications.filterUnread'),
                      count: unreadCount,
                    },
                  ]}
                  value={filter}
                  onChange={setFilter}
                />
              </View>
              {unreadCount > 0 && (
                <PressableScale
                  onPress={onMarkAllRead}
                  scaleTo={0.94}
                  className={[
                    'h-[38px] flex-row items-center gap-[6px] rounded-[12px] px-3',
                    isGlass ? 'border-[0.5px] border-white/25 bg-white/[0.14]' : 'bg-primary/10',
                  ].join(' ')}
                >
                  <CheckIcon
                    size={13}
                    color={isGlass ? '#ffffff' : palette.primary}
                    strokeWidth={3}
                  />
                  <Text
                    className={[
                      'text-[12.5px] font-bold tracking-tight',
                      isGlass ? 'text-white' : 'text-primary',
                    ].join(' ')}
                  >
                    {t('home.notifications.markAllRead')}
                  </Text>
                </PressableScale>
              )}
            </View>
          </View>

          <View
            className={[
              'border-x-[0.5px] border-b-[0.5px]',
              isGlass ? 'border-white/20 bg-glass-base/75' : 'border-black/[0.05] bg-white/95',
            ].join(' ')}
          >
            {visibleItems.length === 0 ? (
              <View className="items-center px-8 py-10">
                <View
                  className={[
                    'mb-3 h-14 w-14 items-center justify-center rounded-full',
                    isGlass ? 'border-[0.5px] border-white/20 bg-white/10' : 'bg-ios-fill',
                  ].join(' ')}
                >
                  <InboxIcon
                    size={24}
                    color={isGlass ? 'rgba(255,255,255,0.7)' : IOS_COLORS.secondary}
                  />
                </View>
                <Text
                  className={[
                    'text-center text-[15px] font-semibold',
                    isGlass ? 'text-white' : 'text-ios-label',
                  ].join(' ')}
                >
                  {t('home.notifications.empty')}
                </Text>
                <Text
                  className={[
                    'mt-[5px] text-center text-[12.5px] leading-[17px]',
                    isGlass ? 'text-white/55' : 'text-ios-secondary',
                  ].join(' ')}
                >
                  {t('home.notifications.emptyDesc')}
                </Text>
              </View>
            ) : (
              <ScrollView
                showsVerticalScrollIndicator={false}
                contentContainerStyle={{ paddingBottom: 10 }}
              >
                {visibleItems.map((item, index) => {
                  const accent = IOS_COLORS[TONE_COLOR[item.tone]];
                  const params = buildParams(item, language);

                  return (
                    <PressableScale
                      key={item.id}
                      scaleTo={0.985}
                      dimTo={0.8}
                      onPress={() => onToggleRead(item.id)}
                      className={[
                        'flex-row gap-3 px-4 py-[13px]',
                        item.read ? '' : isGlass ? 'bg-white/[0.06]' : 'bg-primary/[0.03]',
                      ].join(' ')}
                    >
                      <View
                        style={{ backgroundColor: `${accent}22` }}
                        className="mt-[2px] h-[34px] w-[34px] items-center justify-center rounded-[11px]"
                      >
                        <NotificationIcon kind={item.kind} color={accent} />
                      </View>

                      <View className="min-w-0 flex-1">
                        <View className="flex-row items-start gap-2">
                          <Text
                            className={[
                              'min-w-0 flex-1 text-[14px] font-bold tracking-tight',
                              isGlass ? 'text-white' : 'text-ios-label',
                            ].join(' ')}
                          >
                            {t(`home.notifications.items.${item.kind}.title`, params)}
                          </Text>
                          {!item.read && (
                            <View
                              style={{ backgroundColor: accent }}
                              className="mt-[6px] h-[7px] w-[7px] rounded-full"
                            />
                          )}
                        </View>
                        <Text
                          className={[
                            'mt-[3px] text-[12.5px] leading-[17px]',
                            isGlass ? 'text-white/60' : 'text-ios-secondary',
                          ].join(' ')}
                        >
                          {t(`home.notifications.items.${item.kind}.body`, params)}
                        </Text>
                        <Text
                          className={[
                            'mt-[5px] text-[11px] font-semibold',
                            isGlass ? 'text-white/40' : 'text-ios-tertiary',
                          ].join(' ')}
                        >
                          {relativeLabel(item.minutesAgo, t)}
                        </Text>
                      </View>
                    </PressableScale>
                  );
                })}
                <ListFooterRule count={visibleItems.length} />
              </ScrollView>
            )}
          </View>
        </BlurView>
      </Animated.View>
    </Modal>
  );
}

/** Vạch mảnh cuối danh sách để phần cuộn không bị cụt lủn. */
function ListFooterRule({ count }: { count: number }) {
  const { isGlass } = useTheme();
  if (count === 0) {
    return null;
  }
  return (
    <View
      className={['mx-4 mt-1 h-[0.5px]', isGlass ? 'bg-white/10' : 'bg-ios-separator'].join(' ')}
    />
  );
}

/** Trạng thái thông báo tách riêng để trang chủ và header dùng chung. */
export function useNotifications() {
  const queryClient = useQueryClient();
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);

  const { data } = useQuery({
    queryKey: ['notifications'],
    queryFn: () => notificationApi.listMyNotifications({ page: 1, limit: 50 }),
    enabled: isAuthenticated,
  });

  const markAllAsReadMutation = useMutation({
    mutationFn: () => notificationApi.markAllAsRead(),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['notifications'] });
    },
  });

  const markAsReadMutation = useMutation({
    mutationFn: (id: string) => notificationApi.markAsRead(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['notifications'] });
    },
  });

  const items = data?.items || [];
  const unreadCount = data?.unreadCount || 0;

  const markAllRead = () => {
    markAllAsReadMutation.mutate();
  };

  const toggleRead = (id: string) => {
    const item = items.find((i: AppNotification) => i.id === id);
    if (item && !item.read) {
      markAsReadMutation.mutate(id);
    }
  };

  return { items, unreadCount, markAllRead, toggleRead };
}
