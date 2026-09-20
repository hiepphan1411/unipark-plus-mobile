import React, { useCallback, useMemo, useState } from 'react';
import { useFocusEffect } from '@react-navigation/native';
import { Text, View } from 'react-native';
import {
  formatCurrency,
  formatDayLabel,
  formatTime,
  useTranslation,
} from '../../../core/config/i18n';
import { IOS_COLORS, useTheme } from '../../../core/config/theme';
import type { MainTabScreenProps } from '../../../core/navigation/navigation.types';
import type { ParkingHistoryItem } from '../../../shared/models/user.model';
import { formatDuration } from '../../../shared/utils/format.util';
import { vehicleService } from '../../../shared/services/parking.service';
import {
  Appear,
  ArrowDownLeftIcon,
  ArrowUpRightIcon,
  Badge,
  BikeIcon,
  ChevronDownIcon,
  ChevronRightIcon,
  ClockIcon,
  CollapsibleScreen,
  EmptyState,
  Group,
  PressableScale,
  ReceiptIcon,
  Segmented,
  Separator,
  StatTile,
  StatusPill,
  TicketIcon,
  TrendIcon,
} from '../../../shared/ui';
import { DEMO_HISTORY, sessionMinutes, summarizeHistory } from '../libs/history.demo';

// ============================================================
// Lịch sử gửi xe.
//
// Backend chưa có endpoint liệt kê phiên đỗ của một người dùng nên màn này
// đang đọc DEMO_HISTORY - chỉ cần thay nguồn dữ liệu khi có API.
//
// Bố cục: thẻ tổng quan (phiên đang gửi + số liệu tháng) → bộ lọc → danh sách
// gom theo ngày. Danh sách nạp từng trang PAGE_SIZE lượt một để không đổ hết
// nhật ký ra màn hình ngay lần mở đầu.
// ============================================================

const PAGE_SIZE = 4;

type Filter = 'all' | 'active' | 'completed';

export function ParkingHistoryScreen({}: MainTabScreenProps<'ParkingHistory'>) {
  const { t, language } = useTranslation();
  const { palette, isGlass } = useTheme();

  const [filter, setFilter] = useState<Filter>('all');
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);
  const [historyItems, setHistoryItems] = useState<any[]>(DEMO_HISTORY);

  useFocusEffect(
    useCallback(() => {
      async function load() {
        try {
          const res = await vehicleService.getSessionHistory(1, 100);
          if (res && res.data) {
            const mapped = res.data.map((s: any) => ({
              id: s.id.toString(),
              plate: s.entryPlate,
              checkInAt: s.entryTime,
              checkOutAt: s.exitTime,
              zone: 'Khu A',
              slot: 'A12',
              gateIn: 'Cổng 1',
              gateOut: s.exitTime ? 'Cổng 1' : undefined,
              fee: s.feeToBePaid ?? 3000,
              isMonthlyPass: false,
            }));
            setHistoryItems(mapped.length > 0 ? mapped : DEMO_HISTORY);
          }
        } catch (err) {
          // keep demo data
        }
      }
      void load();
    }, [])
  );

  const items = historyItems;
  const activeSession = items.find((item) => !item.checkOutAt) ?? null;
  const summary = useMemo(() => summarizeHistory(items), [items]);

  const filtered = useMemo(() => {
    if (filter === 'active') {
      return items.filter((item) => !item.checkOutAt);
    }
    if (filter === 'completed') {
      return items.filter((item) => !!item.checkOutAt);
    }
    return items;
  }, [filter, items]);

  const visibleItems = filtered.slice(0, visibleCount);
  const remaining = filtered.length - visibleItems.length;

  // Gom theo ngày để danh sách dài vẫn đọc được mà không cần lịch riêng.
  const groups = useMemo(() => {
    const buckets = new Map<string, ParkingHistoryItem[]>();
    visibleItems.forEach((item) => {
      const label = formatDayLabel(new Date(item.checkInAt), language);
      buckets.set(label, [...(buckets.get(label) ?? []), item]);
    });
    return Array.from(buckets.entries());
  }, [language, visibleItems]);

  const changeFilter = (next: Filter) => {
    setFilter(next);
    setVisibleCount(PAGE_SIZE);
  };

  return (
    <CollapsibleScreen title={t('history.title')} eyebrow={t('history.subtitle')}>
      <View className="px-4">
        {/* Tổng quan */}
        <Appear index={0}>
          <Group>
            <View className="flex-row items-center gap-3 px-4 pb-[14px] pt-4">
              <View
                className={[
                  'h-[44px] w-[44px] items-center justify-center rounded-[14px]',
                  activeSession
                    ? isGlass
                      ? 'border-[0.5px] border-white/25 bg-white/15'
                      : 'bg-primary/10'
                    : isGlass
                      ? 'bg-white/10'
                      : 'bg-ios-fill',
                ].join(' ')}
              >
                <BikeIcon
                  size={23}
                  color={
                    activeSession
                      ? isGlass
                        ? palette.primaryLight
                        : palette.primary
                      : IOS_COLORS.secondary
                  }
                />
              </View>
              <View className="min-w-0 flex-1">
                <Text
                  numberOfLines={1}
                  className={[
                    'text-[16px] font-bold tracking-tight',
                    isGlass ? 'text-white' : 'text-ios-label',
                  ].join(' ')}
                >
                  {activeSession
                    ? t('history.overview.activeTitle')
                    : t('history.overview.idleTitle')}
                </Text>
                <Text
                  numberOfLines={1}
                  className={[
                    'mt-[2px] text-[12.5px]',
                    isGlass ? 'text-white/55' : 'text-ios-secondary',
                  ].join(' ')}
                >
                  {activeSession
                    ? t('history.overview.activeDesc', {
                        time: formatTime(new Date(activeSession.checkInAt), language),
                        zone: activeSession.zone ?? '—',
                      })
                    : t('history.overview.idleDesc')}
                </Text>
              </View>
              {!!activeSession && <StatusPill label={t('home.session.parked')} />}
            </View>

            <Separator />

            <View className="gap-[10px] p-3">
              <View className="flex-row gap-[10px]">
                <StatTile
                  icon={<TrendIcon size={17} color={IOS_COLORS.green} />}
                  value={summary.trips}
                  label={t('history.overview.trips')}
                />
                <StatTile
                  icon={
                    <ClockIcon
                      size={17}
                      color={isGlass ? palette.primaryLight : palette.primary}
                      strokeWidth={2}
                    />
                  }
                  value={Math.round(summary.minutes / 60)}
                  label={t('history.overview.hours')}
                />
              </View>
              <View className="flex-row gap-[10px]">
                <StatTile
                  icon={<ReceiptIcon size={17} color={IOS_COLORS.blue} strokeWidth={2} />}
                  value={formatCurrency(summary.spent, language)}
                  label={t('history.overview.spent')}
                />
                <StatTile
                  icon={<TicketIcon size={17} color={IOS_COLORS.orange} strokeWidth={2} />}
                  value={formatCurrency(summary.saved, language)}
                  label={t('history.overview.saved')}
                  tone="primary"
                />
              </View>
            </View>
          </Group>
        </Appear>

        {/* Bộ lọc */}
        <Appear index={1} className="mt-6">
          <Segmented
            options={[
              { value: 'all', label: t('history.filter.all'), count: items.length },
              {
                value: 'active',
                label: t('history.filter.active'),
                count: items.filter((item) => !item.checkOutAt).length,
              },
              {
                value: 'completed',
                label: t('history.filter.completed'),
                count: items.filter((item) => !!item.checkOutAt).length,
              },
            ]}
            value={filter}
            onChange={changeFilter}
          />
        </Appear>

        {/* Danh sách */}
        {filtered.length === 0 ? (
          <Appear index={2}>
            <EmptyState
              icon={
                <ClockIcon
                  size={26}
                  color={isGlass ? '#ffffff' : palette.primary}
                  strokeWidth={1.9}
                />
              }
              title={t('history.emptyFiltered')}
              description={t('history.subtitle')}
            />
          </Appear>
        ) : (
          groups.map(([label, groupItems], groupIndex) => (
            <Appear key={label} index={2 + groupIndex}>
              <Text
                className={[
                  'mx-1 mb-[8px] mt-[22px] text-[12.5px] font-semibold uppercase tracking-[0.6px]',
                  isGlass ? 'text-white/50' : 'text-ios-secondary',
                ].join(' ')}
              >
                {label}
              </Text>
              <View className="gap-[10px]">
                {groupItems.map((item) => (
                  <HistoryCard key={item.id} item={item} />
                ))}
              </View>
            </Appear>
          ))
        )}

        {/* Nạp thêm */}
        {remaining > 0 && (
          <PressableScale
            onPress={() => setVisibleCount((count) => count + PAGE_SIZE)}
            scaleTo={0.97}
            className={[
              'mt-5 h-[46px] flex-row items-center justify-center gap-[7px] rounded-[16px]',
              isGlass
                ? 'border-[0.5px] border-white/25 bg-white/[0.12]'
                : 'border border-black/[0.06] bg-ios-card',
            ].join(' ')}
          >
            <Text
              className={[
                'text-[14px] font-bold tracking-tight',
                isGlass ? 'text-white' : 'text-primary',
              ].join(' ')}
            >
              {t('history.showMore', { count: Math.min(remaining, PAGE_SIZE) })}
            </Text>
            <ChevronDownIcon
              size={15}
              color={isGlass ? '#ffffff' : palette.primary}
              strokeWidth={2.4}
            />
          </PressableScale>
        )}

        {remaining === 0 && filtered.length > PAGE_SIZE && (
          <Text
            className={[
              'mt-5 text-center text-[12px]',
              isGlass ? 'text-white/40' : 'text-ios-tertiary',
            ].join(' ')}
          >
            {t('history.allLoaded')}
          </Text>
        )}
      </View>
    </CollapsibleScreen>
  );
}

/**
 * Một lượt gửi xe. Không dùng icon lớn bên trái nữa: biển số là thông tin
 * người dùng quét mắt tìm trước tiên nên nó được đặt làm tiêu đề, giờ vào/ra
 * xếp thành hai cột cân nhau bên dưới.
 */
function HistoryCard({ item }: { item: ParkingHistoryItem }) {
  const { t, language } = useTranslation();
  const { palette, isGlass } = useTheme();

  const isActive = !item.checkOutAt;
  const minutes = sessionMinutes(item);

  const feeLabel =
    item.fee === null
      ? t('history.pendingFee')
      : item.isMonthlyPass
        ? t('history.monthlyPass')
        : formatCurrency(item.fee, language);

  return (
    <Group>
      <View className="px-4 pb-3 pt-[14px]">
        <View className="flex-row items-start gap-3">
          <View className="min-w-0 flex-1">
            <Text
              numberOfLines={1}
              className={[
                'text-[17px] font-bold tracking-tight',
                isGlass ? 'text-white' : 'text-ios-label',
              ].join(' ')}
            >
              {item.plate}
            </Text>
            <Text
              numberOfLines={1}
              className={[
                'mt-[2px] text-[12.5px]',
                isGlass ? 'text-white/55' : 'text-ios-secondary',
              ].join(' ')}
            >
              {[item.zone, item.slot].filter(Boolean).join(' · ') || '—'}
            </Text>
          </View>
          <Badge
            label={isActive ? t('history.status.active') : t('history.status.completed')}
            tone={isActive ? 'success' : 'info'}
          />
        </View>

        <View className="mt-[14px] flex-row items-center gap-2">
          <TimeCell
            tone="in"
            label={t('history.checkIn')}
            time={formatTime(new Date(item.checkInAt), language)}
            gate={item.gateIn}
          />
          <View
            className={[
              'h-[26px] w-[26px] items-center justify-center rounded-full',
              isGlass ? 'bg-white/10' : 'bg-ios-fill',
            ].join(' ')}
          >
            <ChevronRightIcon
              size={12}
              color={isGlass ? 'rgba(255,255,255,0.5)' : IOS_COLORS.tertiary}
              strokeWidth={2.4}
            />
          </View>
          <TimeCell
            tone="out"
            label={t('history.checkOut')}
            time={
              item.checkOutAt
                ? formatTime(new Date(item.checkOutAt), language)
                : t('history.stillParked')
            }
            gate={item.gateOut}
          />
        </View>
      </View>

      <Separator />

      <View className="flex-row items-center justify-between px-4 py-[11px]">
        <View className="flex-row items-center gap-[6px]">
          <ClockIcon
            size={14}
            color={isGlass ? 'rgba(255,255,255,0.5)' : IOS_COLORS.secondary}
            strokeWidth={2}
          />
          <Text
            className={[
              'text-[12.5px] font-medium',
              isGlass ? 'text-white/55' : 'text-ios-secondary',
            ].join(' ')}
          >
            {minutes === null
              ? t('history.stillParked')
              : formatDuration(minutes, {
                  hour: t('common.hour'),
                  minute: t('common.minute'),
                })}
          </Text>
        </View>

        <View className="flex-row items-center gap-[6px]">
          {item.isMonthlyPass && (
            <TicketIcon size={14} color={IOS_COLORS.orange} strokeWidth={2.1} />
          )}
          <Text
            className={[
              'text-[13.5px] font-bold tracking-tight',
              item.isMonthlyPass
                ? 'text-ios-orange'
                : isGlass
                  ? 'text-primary-light'
                  : 'text-primary',
            ].join(' ')}
          >
            {feeLabel}
          </Text>
        </View>
      </View>
    </Group>
  );
}

function TimeCell({
  tone,
  label,
  time,
  gate,
}: {
  tone: 'in' | 'out';
  label: string;
  time: string;
  gate?: string;
}) {
  const { isGlass } = useTheme();
  const color = tone === 'in' ? IOS_COLORS.green : IOS_COLORS.blue;

  return (
    <View
      className={[
        'min-w-0 flex-1 rounded-[13px] px-[11px] py-[9px]',
        isGlass ? 'bg-white/[0.08]' : 'bg-ios-fill',
      ].join(' ')}
    >
      <View className="flex-row items-center gap-[5px]">
        {tone === 'in' ? (
          <ArrowDownLeftIcon size={13} color={color} strokeWidth={2.4} />
        ) : (
          <ArrowUpRightIcon size={13} color={color} strokeWidth={2.4} />
        )}
        <Text
          numberOfLines={1}
          className={[
            'text-[11px] font-semibold',
            isGlass ? 'text-white/55' : 'text-ios-secondary',
          ].join(' ')}
        >
          {label}
        </Text>
      </View>
      <Text
        numberOfLines={1}
        className={[
          'mt-[3px] text-[15px] font-bold tracking-tight',
          isGlass ? 'text-white' : 'text-ios-label',
        ].join(' ')}
      >
        {time}
      </Text>
      {!!gate && (
        <Text
          numberOfLines={1}
          className={[
            'mt-[1px] text-[10.5px] font-medium',
            isGlass ? 'text-white/40' : 'text-ios-tertiary',
          ].join(' ')}
        >
          {gate}
        </Text>
      )}
    </View>
  );
}
