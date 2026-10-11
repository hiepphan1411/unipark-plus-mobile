import React, { useEffect, useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  runOnJS,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { useTranslation } from '../../../core/config/i18n';
import { useTheme } from '../../../core/config/theme';
import {
  Animated,
  BlurView,
  Button,
  CloseIcon,
  IOS_SPRING,
  Portal,
  PressableScale,
  Segmented,
  Separator,
  Skeleton,
  SkeletonText,
  Text,
  TIMING_FAST,
  useHardwareBack,
} from '../../../shared/ui';
import type { AppNotification, NotificationTone } from '../libs/notification.types';
import { notificationTone } from '../libs/notification.types';

// ============================================================
// Trung tâm thông báo: bảng kính thả xuống từ nút chuông trên header.
//
// Bảng trượt xuống bằng lò xo và co về phía nút chuông khi đóng, nên người
// dùng thấy rõ nó "đến từ" cái chuông vừa bấm. Danh sách theo kiểu hộp thư iOS:
// không icon trang trí, chấm màu nhấn đánh dấu chưa đọc, thời gian canh phải.
// Chạm một thông báo: đánh dấu đã đọc rồi mở màn liên quan (màn cha quyết định đi đâu).
// ============================================================

type Translate = (key: string, params?: Record<string, string | number>) => string;

/** "4 phút trước", "2 giờ trước"… tính từ mốc createdAt của Backend. */
function relativeLabel(createdAt: string, now: number, t: Translate): string {
  const minutesAgo = Math.max(0, Math.floor((now - new Date(createdAt).getTime()) / 60_000));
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

// Thông báo cảnh báo/nguy hiểm tô màu tiêu đề để nổi lên giữa danh sách; loại thường giữ màu chữ.
const TONE_TITLE_CLASS: Record<NotificationTone, string> = {
  info: 'text-ios-label',
  success: 'text-ios-label',
  warning: 'text-ios-orange',
  danger: 'text-ios-red',
};

type Filter = 'all' | 'unread';

export function NotificationCenter({
  visible,
  onClose,
  items,
  unreadCount,
  onMarkAllRead,
  onOpen,
  isLoading = false,
}: {
  visible: boolean;
  onClose: () => void;
  items: AppNotification[];
  unreadCount: number;
  /** Danh sách chưa tải xong lần đầu - giữ chỗ thay vì báo "chưa có thông báo". */
  isLoading?: boolean;
  onMarkAllRead: () => void;
  onOpen: (item: AppNotification) => void;
}) {
  const { t } = useTranslation();
  const { palette, ios, isDark } = useTheme();
  const insets = useSafeAreaInsets();

  const [mounted, setMounted] = useState(visible);
  const [filter, setFilter] = useState<Filter>('unread');
  const [now, setNow] = useState(() => Date.now());
  const progress = useSharedValue(0);

  useEffect(() => {
    if (visible) {
      setMounted(true);
      setNow(Date.now());
      // Mỗi lần mở luôn về tab "Chưa đọc"; đọc hết rồi thì khối trống có nút "Xem tất cả".
      setFilter('unread');
      progress.value = withSpring(1, IOS_SPRING);
      return;
    }
    progress.value = withTiming(0, TIMING_FAST, (finished) => {
      if (finished) {
        runOnJS(setMounted)(false);
      }
    });
  }, [visible, progress]);

  useHardwareBack(visible, onClose);

  const backdropStyle = useAnimatedStyle(() => ({ opacity: progress.value }));

  const panelStyle = useAnimatedStyle(() => ({
    opacity: progress.value,
    transform: [
      { translateY: (1 - progress.value) * -24 },
      { scale: 0.92 + progress.value * 0.08 },
    ],
  }));

  const visibleItems = useMemo(
    () => (filter === 'unread' ? items.filter((item) => !item.isRead) : items),
    [filter, items]
  );

  if (!mounted) {
    return null;
  }

  return (
    // Vẽ qua Portal (không dùng Modal) để nhận đúng màu chế độ tối ở mọi nền tảng.
    <Portal>
      <View style={StyleSheet.absoluteFill} pointerEvents={visible ? 'auto' : 'none'}>
        <Animated.View style={[StyleSheet.absoluteFill, backdropStyle]}>
          <Pressable
            className="flex-1 bg-black/30"
            onPress={onClose}
            accessibilityRole="button"
            accessibilityLabel={t('common.close')}
          />
        </Animated.View>

        <Animated.View
          style={[
            {
              position: 'absolute',
              top: insets.top + 54,
              left: 12,
              right: 12,
              maxHeight: '74%',
              // Điểm neo ở góc trên phải để bảng "bung ra" từ phía nút chuông.
              transformOrigin: 'top right',
              shadowColor: '#000',
              shadowOpacity: isDark ? 0.5 : 0.18,
              shadowRadius: 30,
              shadowOffset: { width: 0, height: 14 },
              elevation: 18,
              overflow: 'hidden',
              borderRadius: 30,
            },
            panelStyle,
          ]}
        >
          <BlurView intensity={80} tint={isDark ? 'dark' : 'light'} className="w-full">
            <View className="w-full bg-ios-elevated/[0.9]">
              <View className="px-5 pb-3 pt-5">
                <View className="flex-row items-start gap-3">
                  <View className="min-w-0 flex-1">
                    <Text className="text-[22px] font-bold tracking-tight text-ios-label">
                      {t('home.notifications.title')}
                    </Text>
                    {isLoading ? (
                      <SkeletonText size={13} width="45%" className="mt-[2px]" />
                    ) : (
                      <Text numberOfLines={1} className="mt-[2px] text-[13px] text-ios-secondary">
                        {unreadCount > 0
                          ? t('home.notifications.subtitle', { count: unreadCount })
                          : t('home.notifications.allRead')}
                      </Text>
                    )}
                  </View>
                  <Pressable
                    onPress={onClose}
                    hitSlop={10}
                    accessibilityRole="button"
                    accessibilityLabel={t('common.close')}
                    className="h-[30px] w-[30px] items-center justify-center rounded-full bg-ios-fill active:opacity-60"
                  >
                    <CloseIcon size={14} color={ios.secondary} strokeWidth={2.6} />
                  </Pressable>
                </View>

                <View className="mt-4">
                  <Segmented
                    options={[
                      { value: 'unread', label: t('home.notifications.filterUnread') },
                      { value: 'all', label: t('home.notifications.filterAll') },
                    ]}
                    value={filter}
                    onChange={setFilter}
                  />
                </View>
                {unreadCount > 0 && (
                  <PressableScale
                    onPress={onMarkAllRead}
                    scaleTo={0.95}
                    hitSlop={8}
                    className="mt-3 self-end"
                  >
                    <Text className="text-[15px] font-medium text-primary">
                      {t('home.notifications.markAllRead')}
                    </Text>
                  </PressableScale>
                )}
              </View>

              <View className="h-[0.5px] bg-ios-separator" />

              {isLoading && items.length === 0 ? (
                <NotificationListSkeleton />
              ) : visibleItems.length === 0 ? (
                <View className="items-center px-8 py-10">
                  <Text className="text-center text-[16px] font-semibold text-ios-label">
                    {filter === 'unread' && items.length > 0
                      ? t('home.notifications.allRead')
                      : t('home.notifications.empty')}
                  </Text>
                  <Text className="mt-[5px] text-center text-[13.5px] leading-[18px] text-ios-secondary">
                    {t('home.notifications.emptyDesc')}
                  </Text>
                  {filter === 'unread' && items.length > 0 && (
                    <View className="mt-4">
                      <Button
                        title={t('home.notifications.showAll')}
                        size="sm"
                        variant="secondary"
                        fullWidth={false}
                        onPress={() => setFilter('all')}
                      />
                    </View>
                  )}
                </View>
              ) : (
                <ScrollView
                  showsVerticalScrollIndicator={false}
                  contentContainerStyle={{ paddingBottom: 8 }}
                >
                  {visibleItems.map((item, index) => (
                    <React.Fragment key={item.id}>
                      <PressableScale
                        scaleTo={0.99}
                        dimTo={0.7}
                        onPress={() => onOpen(item)}
                        accessibilityRole="button"
                        accessibilityState={{ selected: !item.isRead }}
                        className="active:bg-ios-ink/[0.05]"
                      >
                        {/* Kiểu hộp thư iOS: chấm màu nhấn ở lề trái đánh dấu chưa đọc */}
                        <View className="flex-row gap-[10px] py-[12px] pl-3 pr-5">
                          <View className="w-[10px] items-center pt-[6px]">
                            {!item.isRead && (
                              <View
                                style={{ backgroundColor: palette.primary }}
                                className="h-[9px] w-[9px] rounded-full"
                              />
                            )}
                          </View>
                          <View className="min-w-0 flex-1">
                            <View className="flex-row items-baseline gap-2">
                              <Text
                                numberOfLines={1}
                                className={[
                                  'min-w-0 flex-1 text-[15.5px] tracking-tight',
                                  item.isRead ? 'font-medium' : 'font-semibold',
                                  TONE_TITLE_CLASS[notificationTone(item.type)],
                                ].join(' ')}
                              >
                                {item.title}
                              </Text>
                              <Text className="text-[13px] text-ios-secondary">
                                {relativeLabel(item.createdAt, now, t)}
                              </Text>
                            </View>
                            <Text
                              numberOfLines={3}
                              className="mt-[3px] text-[14px] leading-[19px] text-ios-secondary"
                            >
                              {item.body}
                            </Text>
                          </View>
                        </View>
                      </PressableScale>
                      {index < visibleItems.length - 1 && <Separator inset={32} />}
                    </React.Fragment>
                  ))}
                </ScrollView>
              )}
            </View>
          </BlurView>
        </Animated.View>
      </View>
    </Portal>
  );
}

/** Giữ chỗ danh sách thông báo - cùng khung dòng hộp thư (chấm, tiêu đề + giờ, hai dòng nội dung). */
function NotificationListSkeleton() {
  const rows = [
    { title: '55%', body: '92%' },
    { title: '48%', body: '84%' },
    { title: '60%', body: '88%' },
  ] as const;

  return (
    <View className="pb-2">
      {rows.map((row, index) => (
        <React.Fragment key={index}>
          <View className="flex-row gap-[10px] py-[12px] pl-3 pr-5">
            <View className="w-[10px]" />
            <View className="min-w-0 flex-1">
              <View className="flex-row items-center gap-2">
                <View className="min-w-0 flex-1">
                  <SkeletonText size={15.5} width={row.title} />
                </View>
                <Skeleton width={48} height={10} radius={4} />
              </View>
              <SkeletonText size={14} lineHeight={19} width={row.body} className="mt-[3px]" />
              <SkeletonText size={14} lineHeight={19} width="50%" />
            </View>
          </View>
          {index < rows.length - 1 && <Separator inset={32} />}
        </React.Fragment>
      ))}
    </View>
  );
}
