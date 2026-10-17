import React, { useState } from 'react';
import { RefreshControl, ScrollView, View } from 'react-native';
import { formatShortDate, formatTime, useTranslation } from '../../../core/config/i18n';
import type { Language } from '../../../core/config/i18n';
import { useTheme } from '../../../core/config/theme';
import type { RootStackScreenProps } from '../../../core/navigation/navigation.types';
import { useLoadingStore } from '../../../shared/store/loading.store';
import { getApiErrorMessage } from '../../../shared/utils/api-error.util';
import type {
  MyRfidCard,
  MyRfidCardRequest,
  RfidBatchStatus,
  RfidCardBatch,
  RfidCardStatus,
  RfidRequestStatus,
} from '../../../shared/models/user.model';
import {
  Appear,
  Badge,
  Button,
  CardIcon,
  ChevronRightIcon,
  Group,
  GroupTitle,
  ListRow,
  LockIcon,
  NavigationHeader,
  PlusIcon,
  PressableScale,
  ScreenContainer,
  Separator,
  showAlert,
  Skeleton,
  Text,
  WarnIcon,
  type BadgeTone,
} from '../../../shared/ui';
import { useMyRfidCards } from '../libs/use-my-rfid-cards';
import { CARD_RATIO, RfidCardFace } from './components/RfidCardFace';
import { CardActionBar, type CardAction } from './components/CardActionBar';
import { RequestProgress } from './components/RequestProgress';
import { RegisterCardSheet } from './components/RegisterCardSheet';
import { ReportLostSheet } from './components/ReportLostSheet';

const SIDE = 16;
const CARD_GAP = 12;

const CARD_TONE: Record<RfidCardStatus, BadgeTone> = {
  ACTIVE: 'success',
  LOCKED: 'warning',
  LOST: 'danger',
  REVOKED: 'neutral',
};

const BATCH_TONE: Record<RfidBatchStatus, BadgeTone> = {
  OPEN: 'success',
  UPCOMING: 'info',
  FULL: 'warning',
  CLOSED: 'neutral',
};

const REQUEST_TONE: Record<RfidRequestStatus, BadgeTone> = {
  PENDING: 'warning',
  APPROVED: 'info',
  ISSUED: 'success',
  REJECTED: 'danger',
  CANCELLED: 'neutral',
};

// ============================================================
// Thẻ RFID của tôi, bố cục như mục quản lý thẻ của app ngân hàng: thẻ vẽ thật ở đầu màn (vuốt
// ngang khi có nhiều thẻ), hàng nút Khoá thẻ / Báo mất / Thẻ mới, thông tin thẻ, tiến trình yêu
// cầu cấp thẻ và các đợt đăng ký. Thẻ mới chỉ đăng ký được trong đợt đang mở (thẻ in theo lô).
// ============================================================
export function RfidCardsScreen({ navigation }: RootStackScreenProps<'RfidCards'>) {
  const { t, language } = useTranslation();
  const { ios } = useTheme();
  const {
    overview,
    pastRequests,
    isLoading,
    isRefreshing,
    loadFailed,
    refresh,
    lock,
    reportLost,
    register,
    cancelRequest,
  } = useMyRfidCards();

  const [viewportWidth, setViewportWidth] = useState(0);
  const [cardIndex, setCardIndex] = useState(0);
  const [lostTarget, setLostTarget] = useState<MyRfidCard | null>(null);
  const [registerOpen, setRegisterOpen] = useState(false);
  const [registerBatchId, setRegisterBatchId] = useState<string | null>(null);
  const [sheetError, setSheetError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const cards = overview?.cards ?? [];
  const current = cards[Math.min(cardIndex, cards.length - 1)] ?? null;
  const cardWidth = Math.max(viewportWidth - SIDE * 2, 0);
  const hasOpenBatch = overview?.batches.some((batch) => batch.status === 'OPEN') ?? false;
  const isReplacement = cards.some((card) => card.status === 'LOST');

  const fail = (err: unknown) =>
    showAlert(t('common.error'), getApiErrorMessage(err, language), undefined, { tone: 'danger' });

  const toggleLock = (card: MyRfidCard) => {
    const locking = card.status === 'ACTIVE';
    showAlert(
      t(locking ? 'rfidCard.actions.lockTitle' : 'rfidCard.actions.unlockTitle', { last4: card.last4 }),
      t(locking ? 'rfidCard.actions.lockDesc' : 'rfidCard.actions.unlockDesc'),
      [
        { text: t('common.cancel'), style: 'cancel' },
        {
          text: t(locking ? 'rfidCard.actions.lock' : 'rfidCard.actions.unlock'),
          onPress: async () => {
            try {
              await useLoadingStore.getState().withLoading(() => lock(card, locking), t('common.loading'));
            } catch (err) {
              fail(err);
            }
          },
        },
      ]
    );
  };

  /** Đăng ký chỉ mở khi được phép - nếu không thì nói rõ lý do thay vì làm mờ nút. */
  const openRegister = (batchId: string | null = null) => {
    if (!overview) return;
    if (overview.registerBlockedReason) {
      showAlert(t('rfidCard.actions.newCard'), t(`rfidCard.register.blocked.${overview.registerBlockedReason}`));
      return;
    }
    if (!hasOpenBatch) {
      showAlert(t('rfidCard.actions.newCard'), t('rfidCard.register.noOpenBatch'));
      return;
    }
    setSheetError('');
    setRegisterBatchId(batchId);
    setRegisterOpen(true);
  };

  const submitRegister = async (batchId: string, note: string) => {
    setIsSubmitting(true);
    setSheetError('');
    try {
      await register(batchId, note);
      setRegisterOpen(false);
      const batchName = overview?.batches.find((batch) => batch.id === batchId)?.name ?? '';
      showAlert(t('common.success'), t('rfidCard.register.success', { batch: batchName }), undefined, {
        tone: 'success',
      });
    } catch (err) {
      setSheetError(getApiErrorMessage(err, language));
    } finally {
      setIsSubmitting(false);
    }
  };

  const submitLost = async (card: MyRfidCard, note: string) => {
    setIsSubmitting(true);
    setSheetError('');
    try {
      await reportLost(card, note);
      setLostTarget(null);
      showAlert(t('common.success'), t('rfidCard.lost.success', { last4: card.last4 }), undefined, {
        tone: 'success',
      });
    } catch (err) {
      setSheetError(getApiErrorMessage(err, language));
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleCancelRequest = (request: MyRfidCardRequest) => {
    showAlert(t('rfidCard.request.cancelTitle'), t('rfidCard.request.cancelDesc'), [
      { text: t('common.cancel'), style: 'cancel' },
      {
        text: t('rfidCard.request.cancel'),
        style: 'destructive',
        onPress: async () => {
          try {
            await useLoadingStore.getState().withLoading(() => cancelRequest(request), t('common.loading'));
            showAlert(t('common.success'), t('rfidCard.request.cancelSuccess'), undefined, { tone: 'success' });
          } catch (err) {
            fail(err);
          }
        },
      },
    ]);
  };

  const handleBatchPress = (batch: RfidCardBatch) => {
    if (batch.status === 'OPEN') {
      openRegister(batch.id);
    } else if (batch.status === 'UPCOMING') {
      showAlert(
        t('rfidCard.batches.notOpenTitle'),
        t('rfidCard.batches.notOpenDesc', {
          name: batch.name,
          date: `${formatShortDate(new Date(batch.registrationStartAt), language)} ${formatTime(
            new Date(batch.registrationStartAt),
            language
          )}`,
        })
      );
    } else if (batch.status === 'FULL') {
      showAlert(t('rfidCard.batches.status.FULL'), t('rfidCard.batches.fullDesc', { name: batch.name }));
    }
  };

  const actions: CardAction[] = current
    ? [
        {
          key: 'lock',
          label: t(current.status === 'LOCKED' ? 'rfidCard.actions.unlock' : 'rfidCard.actions.lock'),
          icon: (color) => <LockIcon size={24} color={color} strokeWidth={1.9} />,
          disabled: current.status === 'LOST' || current.status === 'REVOKED',
          onPress: () => toggleLock(current),
        },
        {
          key: 'lost',
          label: t('rfidCard.actions.reportLost'),
          icon: (color) => <WarnIcon size={24} color={color} strokeWidth={1.9} />,
          disabled: current.status === 'LOST' || current.status === 'REVOKED',
          destructive: true,
          onPress: () => {
            setSheetError('');
            setLostTarget(current);
          },
        },
        {
          key: 'new',
          label: t('rfidCard.actions.newCard'),
          icon: (color) => <PlusIcon size={24} color={color} strokeWidth={2} />,
          onPress: () => openRegister(),
        },
      ]
    : [];

  return (
    <ScreenContainer>
      <NavigationHeader
        title={t('rfidCard.title')}
        subtitle={t('rfidCard.subtitle')}
        onBack={() => navigation.goBack()}
      />

      <ScrollView
        onLayout={(event) => setViewportWidth(event.nativeEvent.layout.width)}
        contentContainerStyle={{ paddingTop: 8, paddingBottom: 48 }}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={isRefreshing} onRefresh={refresh} tintColor={ios.secondary} />
        }
      >
        {viewportWidth > 0 && (
          <>
            {/* Thẻ: vuốt ngang khi có nhiều thẻ, thẻ đang hiển thị quyết định hàng nút bên dưới */}
            {isLoading && !overview ? (
              <View style={{ paddingHorizontal: SIDE }}>
                <Skeleton width={cardWidth} height={Math.round(cardWidth / CARD_RATIO)} radius={20} />
              </View>
            ) : cards.length > 0 ? (
              <Appear index={0}>
                <ScrollView
                  horizontal
                  scrollEnabled={cards.length > 1}
                  showsHorizontalScrollIndicator={false}
                  snapToInterval={cardWidth + CARD_GAP}
                  decelerationRate="fast"
                  disableIntervalMomentum
                  scrollEventThrottle={32}
                  onScroll={(event) => {
                    const next = Math.round(event.nativeEvent.contentOffset.x / (cardWidth + CARD_GAP));
                    if (next !== cardIndex) setCardIndex(Math.max(0, Math.min(next, cards.length - 1)));
                  }}
                  contentContainerStyle={{ paddingHorizontal: SIDE, gap: CARD_GAP }}
                >
                  {cards.map((card) => (
                    <RfidCardFace
                      key={card.id}
                      card={card}
                      holderName={overview?.holderName ?? null}
                      width={cardWidth}
                    />
                  ))}
                </ScrollView>
                {cards.length > 1 && (
                  <View className="mt-3 flex-row items-center justify-center gap-[6px]">
                    {cards.map((card, index) => (
                      <View
                        key={card.id}
                        className={[
                          'h-[7px] rounded-full',
                          index === cardIndex ? 'w-[18px] bg-primary' : 'w-[7px] bg-ios-ink/[0.18]',
                        ].join(' ')}
                      />
                    ))}
                  </View>
                )}
              </Appear>
            ) : (
              <Appear index={0}>
                <EmptyCard
                  width={cardWidth}
                  onRegister={hasOpenBatch && overview?.canRegister ? () => openRegister() : undefined}
                />
              </Appear>
            )}

            {current && (
              <Appear index={1}>
                <View className="mt-5">
                  <CardActionBar actions={actions} />
                </View>
              </Appear>
            )}

            <View style={{ paddingHorizontal: SIDE }}>
              {loadFailed && !overview && (
                <Text className="mx-4 mt-6 text-center text-[14px] text-ios-secondary">
                  {t('errors.network')}
                </Text>
              )}

              {current && (
                <Appear index={2}>
                  <GroupTitle>{t('rfidCard.info.title')}</GroupTitle>
                  <Group>
                    <ListRow
                      title={t('rfidCard.info.number')}
                      value={`•••• ${current.last4}`}
                      showChevron={false}
                    />
                    <ListRow
                      title={t('rfidCard.info.status')}
                      rightSlot={
                        <Badge label={t(`rfidCard.status.${current.status}`)} tone={CARD_TONE[current.status]} />
                      }
                      showChevron={false}
                    />
                    {current.status === 'LOCKED' && current.lockedAt && (
                      <ListRow
                        title={t('rfidCard.info.lockedAt')}
                        value={formatDateTime(current.lockedAt, language)}
                        showChevron={false}
                      />
                    )}
                    {current.lostAt && (
                      <ListRow
                        title={t('rfidCard.info.lostAt')}
                        value={formatDateTime(current.lostAt, language)}
                        showChevron={false}
                      />
                    )}
                    <ListRow
                      title={t('rfidCard.info.issuedAt')}
                      value={formatShortDate(new Date(current.issuedAt), language)}
                      showChevron={false}
                      last
                    />
                  </Group>
                  <Text className="mx-4 mt-2 text-[13px] leading-[18px] text-ios-secondary">
                    {t(`rfidCard.statusHint.${current.status}`)}
                  </Text>
                </Appear>
              )}

              {overview?.openRequest && (
                <Appear index={3}>
                  <GroupTitle>{t('rfidCard.request.title')}</GroupTitle>
                  <RequestProgress
                    request={overview.openRequest}
                    onCancel={() => overview.openRequest && handleCancelRequest(overview.openRequest)}
                  />
                </Appear>
              )}

              {overview && (
                <Appear index={4}>
                  <GroupTitle>{t('rfidCard.batches.title')}</GroupTitle>
                  <Group>
                    {overview.batches.length === 0 ? (
                      <Text className="px-4 py-[14px] text-[15px] leading-[21px] text-ios-secondary">
                        {t('rfidCard.batches.empty')}
                      </Text>
                    ) : (
                      overview.batches.map((batch, index) => (
                        <React.Fragment key={batch.id}>
                          <PressableScale
                            onPress={() => handleBatchPress(batch)}
                            scaleTo={0.99}
                            dimTo={0.7}
                            className="active:bg-ios-ink/[0.05]"
                          >
                            <View className="flex-row items-center gap-3 px-4 py-[12px]">
                              <View className="min-w-0 flex-1">
                                <Text
                                  numberOfLines={1}
                                  className="text-[16.5px] tracking-tight text-ios-label"
                                >
                                  {batch.name}
                                </Text>
                                <Text className="mt-[2px] text-[13px] text-ios-secondary">
                                  {t('rfidCard.batches.window', {
                                    start: formatShortDate(new Date(batch.registrationStartAt), language),
                                    end: formatShortDate(new Date(batch.registrationEndAt), language),
                                  })}
                                </Text>
                                <Text className="mt-[1px] text-[13px] text-ios-secondary">
                                  {batch.remaining === null
                                    ? t('rfidCard.batches.unlimited')
                                    : t('rfidCard.batches.remaining', { count: batch.remaining })}
                                </Text>
                              </View>
                              <Badge
                                label={t(`rfidCard.batches.status.${batch.status}`)}
                                tone={BATCH_TONE[batch.status]}
                              />
                              {batch.status === 'OPEN' && <ChevronRightIcon color={ios.tertiary} />}
                            </View>
                          </PressableScale>
                          {index < overview.batches.length - 1 && <Separator />}
                        </React.Fragment>
                      ))
                    )}
                  </Group>
                  <Text className="mx-4 mt-2 text-[13px] leading-[18px] text-ios-secondary">
                    {t('rfidCard.batches.hint')}
                  </Text>
                </Appear>
              )}

              {pastRequests.length > 0 && (
                <Appear index={5}>
                  <GroupTitle>{t('rfidCard.request.historyTitle')}</GroupTitle>
                  <Group>
                    {pastRequests.map((request, index) => (
                      <React.Fragment key={request.id}>
                        <View className="flex-row items-center gap-3 px-4 py-[12px]">
                          <View className="min-w-0 flex-1">
                            <Text numberOfLines={1} className="text-[16px] tracking-tight text-ios-label">
                              {t(`rfidCard.request.type.${request.type}`)}
                            </Text>
                            <Text numberOfLines={1} className="mt-[2px] text-[13px] text-ios-secondary">
                              {request.batch.name}, {formatShortDate(new Date(request.createdAt), language)}
                            </Text>
                            {request.status === 'REJECTED' && !!request.rejectReason && (
                              <Text className="mt-[2px] text-[13px] text-ios-red">
                                {t('rfidCard.request.rejectReason', { reason: request.rejectReason })}
                              </Text>
                            )}
                            {request.status === 'ISSUED' && !!request.cardLast4 && (
                              <Text className="mt-[2px] text-[13px] text-ios-secondary">
                                {t('rfidCard.request.cardIssued', { last4: request.cardLast4 })}
                              </Text>
                            )}
                          </View>
                          <Badge
                            label={t(`rfidCard.request.status.${request.status}`)}
                            tone={REQUEST_TONE[request.status]}
                          />
                        </View>
                        {index < pastRequests.length - 1 && <Separator />}
                      </React.Fragment>
                    ))}
                  </Group>
                </Appear>
              )}
            </View>
          </>
        )}
      </ScrollView>

      <ReportLostSheet
        card={lostTarget}
        isSubmitting={isSubmitting}
        error={sheetError}
        onClose={() => setLostTarget(null)}
        onSubmit={submitLost}
      />
      <RegisterCardSheet
        visible={registerOpen}
        batches={overview?.batches ?? []}
        initialBatchId={registerBatchId}
        isReplacement={isReplacement}
        isSubmitting={isSubmitting}
        error={sheetError}
        onClose={() => setRegisterOpen(false)}
        onSubmit={submitRegister}
      />
    </ScreenContainer>
  );
}

function formatDateTime(iso: string, language: Language): string {
  const date = new Date(iso);
  return `${formatShortDate(date, language)} ${formatTime(date, language)}`;
}

/** Chưa có thẻ: khung thẻ viền nét đứt cùng kích thước thẻ thật, kèm lời mời đăng ký. */
function EmptyCard({ width, onRegister }: { width: number; onRegister?: () => void }) {
  const { t } = useTranslation();
  const { ios } = useTheme();

  return (
    <View style={{ paddingHorizontal: SIDE }}>
      <View
        style={{ width, minHeight: Math.round(width / CARD_RATIO), borderColor: ios.tertiary }}
        className="items-center justify-center rounded-[20px] border-2 border-dashed px-6 py-5"
      >
        <CardIcon size={34} color={ios.secondary} strokeWidth={1.6} />
        <Text className="mt-3 text-center text-[17px] font-semibold tracking-tight text-ios-label">
          {t('rfidCard.empty.title')}
        </Text>
        <Text className="mt-1 text-center text-[13.5px] leading-[19px] text-ios-secondary">
          {t('rfidCard.empty.desc')}
        </Text>
        {onRegister && (
          <View className="mt-4">
            <Button title={t('rfidCard.empty.register')} size="md" onPress={onRegister} />
          </View>
        )}
      </View>
    </View>
  );
}
