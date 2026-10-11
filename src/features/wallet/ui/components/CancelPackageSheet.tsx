import React, { useCallback, useEffect, useState } from 'react';
import { View } from 'react-native';
import { formatCurrency, formatShortDate, useTranslation } from '../../../../core/config/i18n';
import { useTheme } from '../../../../core/config/theme';
import type {
  ActivePackage,
  PackageCancellationItem,
  PackageCancellationQuote,
  PackageCancellationResult,
} from '../../../../shared/models/user.model';
import { parseMoney, paymentService } from '../../../../shared/services/parking.service';
import { useAuthStore } from '../../../../shared/store/auth.store';
import { getApiErrorMessage, isHttpStatus } from '../../../../shared/utils/api-error.util';
import {
  Button,
  Group,
  Separator,
  Sheet,
  showAlert,
  SkeletonRow,
  SkeletonText,
  Text,
  TextButton,
  WarnIcon,
} from '../../../../shared/ui';
import { buildDemoCancellationQuote } from '../../libs/cancellation-policy';

// ============================================================
// Bảng hủy gói tháng: số tiền hoàn do Backend tính (app không tự tính tiền), chi tiết từng lần
// mua kèm công thức, chính sách và các hệ quả của việc hủy. Hủy cần xác nhận hai bước (nút
// trong bảng + hộp thoại) và gửi kèm đúng số tiền đã hiển thị: Backend tính lại, lệch thì trả
// 409 - bảng tự tải lại số mới để người dùng xem lại, không có chuyện hoàn sai số đã thấy.
// ============================================================

export function CancelPackageSheet({
  visible,
  onClose,
  activePackage,
  demoPrice,
  onCancelled,
}: {
  visible: boolean;
  onClose: () => void;
  activePackage: ActivePackage | null;
  /** Giá gói mẫu cho chế độ bỏ qua đăng nhập. */
  demoPrice: number;
  onCancelled: (result: PackageCancellationResult) => void;
}) {
  const { t, language } = useTranslation();
  const { ios } = useTheme();
  const isBypassMode = useAuthStore((s) => s.isBypassMode);

  const [quote, setQuote] = useState<PackageCancellationQuote | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [changedNotice, setChangedNotice] = useState(false);

  const loadQuote = useCallback(async () => {
    setIsLoading(true);
    setError('');
    try {
      if (isBypassMode) {
        setQuote(activePackage ? buildDemoCancellationQuote(activePackage, demoPrice) : null);
        return;
      }
      setQuote(await paymentService.getCancellationQuote());
    } catch (err) {
      setQuote(null);
      setError(getApiErrorMessage(err, language));
    } finally {
      setIsLoading(false);
    }
  }, [activePackage, demoPrice, isBypassMode, language]);

  useEffect(() => {
    if (visible) {
      setChangedNotice(false);
      void loadQuote();
    }
  }, [visible, loadQuote]);

  const total = quote ? parseMoney(quote.totalRefund) : 0;
  const money = (value: string | number) =>
    formatCurrency(typeof value === 'number' ? value : parseMoney(value), language);

  const submit = async () => {
    if (!quote) {
      return;
    }
    if (isBypassMode) {
      showAlert(t('common.notice'), t('settings.system.bypassDesc'));
      return;
    }
    setIsSubmitting(true);
    setError('');
    try {
      onCancelled(await paymentService.cancelPackage(quote.totalRefund));
    } catch (err) {
      if (isHttpStatus(err, 409)) {
        // Vừa qua mốc 24 giờ / vừa gửi xe: số hoàn đã khác - tải lại cho người dùng xem lại
        setChangedNotice(true);
        await loadQuote();
      } else {
        setError(getApiErrorMessage(err, language));
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const confirm = () => {
    showAlert(
      t('wallet.cancel.confirmTitle'),
      t('wallet.cancel.confirmDesc', { amount: money(total) }),
      [
        { text: t('wallet.cancel.keep'), style: 'cancel' },
        {
          text: t('wallet.cancel.confirmAction'),
          style: 'destructive',
          onPress: () => void submit(),
        },
      ]
    );
  };

  return (
    <Sheet
      visible={visible}
      onClose={onClose}
      title={t('wallet.cancel.title')}
      description={t('wallet.cancel.desc')}
      footer={
        <View className="gap-[6px]">
          <Button
            title={
              total > 0
                ? t('wallet.cancel.submit', { amount: money(total) })
                : t('wallet.cancel.submitDisabled')
            }
            variant="destructive"
            isLoading={isSubmitting}
            disabled={!quote || total <= 0 || isLoading}
            onPress={confirm}
          />
          <TextButton
            title={t('wallet.cancel.keep')}
            tone="muted"
            className="items-center"
            onPress={onClose}
          />
        </View>
      }
    >
      {isLoading && !quote ? (
        // Giữ chỗ đúng khung bảng tính (số hoàn + từng lần mua), nhãn tĩnh vẫn hiện thật
        <View className="gap-4">
          <View className="items-center px-2 pt-1">
            <Text className="text-[13px] font-medium text-ios-secondary">
              {t('wallet.cancel.refundLabel')}
            </Text>
            <SkeletonText size={40} lineHeight={46} width={170} className="mt-1" />
          </View>
          <View>
            <Text className="mb-[7px] ml-4 text-[13px] font-medium text-ios-secondary">
              {t('wallet.cancel.itemsTitle')}
            </Text>
            <Group>
              <SkeletonRow titleWidth="50%" subtitleWidth="72%" value last />
            </Group>
          </View>
        </View>
      ) : !quote ? (
        <Text className="px-1 py-6 text-center text-[14px] leading-[19px] text-ios-red">
          {error || t('wallet.cancel.loadError')}
        </Text>
      ) : (
        <View className="gap-4">
          {/* Số tiền hoàn - thông tin chính */}
          <View className="items-center px-2 pt-1">
            <Text className="text-[13px] font-medium text-ios-secondary">
              {t('wallet.cancel.refundLabel')}
            </Text>
            <Text
              className={[
                'mt-1 text-[40px] font-bold leading-[46px] tracking-tighter',
                total > 0 ? 'text-ios-green' : 'text-ios-secondary',
              ].join(' ')}
            >
              {money(total)}
            </Text>
            {total <= 0 && (
              <Text className="mt-2 text-center text-[13.5px] leading-[19px] text-ios-secondary">
                {t('wallet.cancel.nothingToRefund')}
              </Text>
            )}
          </View>

          {changedNotice && (
            <Text className="px-2 text-center text-[13.5px] leading-[19px] text-ios-orange">
              {t('wallet.cancel.changed')}
            </Text>
          )}
          {!!error && (
            <Text className="px-2 text-center text-[13.5px] leading-[19px] text-ios-red">
              {error}
            </Text>
          )}

          {/* Từng lần mua */}
          <View>
            <Text className="mb-[7px] ml-4 text-[13px] font-medium text-ios-secondary">
              {t('wallet.cancel.itemsTitle')}
            </Text>
            <Group>
              {quote.items.map((item, index) => (
                <React.Fragment key={`${item.userPackageId}-${index}`}>
                  <QuoteItemRow
                    item={item}
                    feePercent={quote.cancellationFeePercent}
                    windowHours={quote.fullRefundWindowHours}
                  />
                  {index < quote.items.length - 1 && <Separator />}
                </React.Fragment>
              ))}
            </Group>
          </View>

          {/* Hệ quả của việc hủy */}
          <View>
            <Text className="mb-[7px] ml-4 text-[13px] font-medium text-ios-secondary">
              {t('wallet.cancel.noteTitle')}
            </Text>
            <Group>
              <View className="gap-[10px] px-4 py-[13px]">
                {quote.hasVehicleInLot && (
                  <View className="flex-row gap-[10px]">
                    <WarnIcon size={17} color={ios.orange} strokeWidth={2.2} />
                    <Text className="min-w-0 flex-1 text-[14px] leading-[20px] text-ios-orange">
                      {t('wallet.cancel.vehicleInLot')}
                    </Text>
                  </View>
                )}
                <Text className="text-[14px] leading-[20px] text-ios-label">
                  {t('wallet.cancel.effect')}
                </Text>
                <Text className="text-[14px] leading-[20px] text-ios-label">
                  {t('wallet.cancel.irreversible')}
                </Text>
              </View>
            </Group>
          </View>

          <CancellationPolicy
            windowHours={quote.fullRefundWindowHours}
            feePercent={quote.cancellationFeePercent}
          />
        </View>
      )}
    </Sheet>
  );
}

/** Một lần mua: tên gói, thời hạn, lý do áp mức hoàn, công thức (nếu hoàn theo ngày) và số tiền. */
function QuoteItemRow({
  item,
  feePercent,
  windowHours,
}: {
  item: PackageCancellationItem;
  feePercent: number;
  windowHours: number;
}) {
  const { t, language } = useTranslation();
  const money = (value: string) => formatCurrency(parseMoney(value), language);
  const period = `${formatShortDate(new Date(item.startsAt), language)} – ${formatShortDate(
    new Date(item.expiresAt),
    language
  )}`;

  const reason: Record<PackageCancellationItem['tier'], string> = {
    NOT_STARTED: t('wallet.cancel.tiers.notStarted'),
    FULL_WINDOW: t('wallet.cancel.tiers.fullWindow', { hours: windowHours }),
    PRORATED: t('wallet.cancel.tiers.prorated', {
      remaining: item.remainingDays,
      total: item.totalDays,
      fee: feePercent,
    }),
    NONE: t('wallet.cancel.tiers.none'),
  };

  return (
    <View className="gap-[3px] px-4 py-[13px]">
      <View className="flex-row items-start gap-3">
        <Text
          numberOfLines={2}
          className="min-w-0 flex-1 text-[15.5px] font-semibold tracking-tight text-ios-label"
        >
          {item.packageName}
        </Text>
        <Text
          className={[
            'text-[15.5px] font-bold tracking-tight',
            parseMoney(item.refundAmount) > 0 ? 'text-ios-green' : 'text-ios-secondary',
          ].join(' ')}
        >
          {money(item.refundAmount)}
        </Text>
      </View>
      <Text className="text-[13px] text-ios-secondary">{period}</Text>
      <Text className="text-[13px] text-ios-secondary">
        {item.sessionsUsed > 0
          ? t('wallet.cancel.sessionsUsed', { count: item.sessionsUsed })
          : t('wallet.cancel.noSessions')}
      </Text>
      <Text className="mt-[3px] text-[13.5px] font-medium leading-[18px] text-ios-label">
        {reason[item.tier]}
      </Text>
      {item.tier === 'PRORATED' && (
        <Text className="text-[13px] leading-[18px] text-ios-secondary">
          {t('wallet.cancel.formula', {
            price: money(item.pricePaid),
            remaining: item.remainingDays,
            total: item.totalDays,
            rate: 100 - feePercent,
            refund: money(item.refundAmount),
          })}
        </Text>
      )}
    </View>
  );
}

/** Ba điều khoản hoàn tiền - dùng cả ở bảng hủy và màn mua gói. */
export function CancellationPolicy({
  windowHours,
  feePercent,
}: {
  windowHours: number;
  feePercent: number;
}) {
  const { t } = useTranslation();
  const rules = [
    t('wallet.cancel.policy.one', { hours: windowHours }),
    t('wallet.cancel.policy.two', { fee: feePercent }),
    t('wallet.cancel.policy.three'),
  ];

  return (
    <View>
      <Text className="mb-[7px] ml-4 text-[13px] font-medium text-ios-secondary">
        {t('wallet.cancel.policyTitle')}
      </Text>
      <Group>
        {rules.map((rule, index) => (
          <React.Fragment key={index}>
            <View className="flex-row items-start gap-3 px-4 py-[12px]">
              <Text className="w-[14px] text-[14.5px] font-semibold text-ios-secondary">
                {index + 1}
              </Text>
              <Text className="min-w-0 flex-1 text-[14.5px] leading-[20px] text-ios-label">
                {rule}
              </Text>
            </View>
            {index < rules.length - 1 && <Separator inset={42} />}
          </React.Fragment>
        ))}
      </Group>
    </View>
  );
}
