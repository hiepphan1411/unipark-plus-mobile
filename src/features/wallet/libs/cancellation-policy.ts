import type {
  ActivePackage,
  PackageCancellationQuote,
} from '../../../shared/models/user.model';

// ============================================================
// Chính sách hủy gói - BẢN ĐỂ HIỂN THỊ ở màn mua gói (trước khi có bảng tính của Backend).
// Phải khớp FULL_REFUND_WINDOW_HOURS / CANCELLATION_FEE_PERCENT trong
// unipark-plus-core/src/modules/payment/util/payment.constants.ts. Số tiền hoàn thật luôn do
// Backend tính (GET /payment/packages/me/cancellation) - app không tự tính tiền.
// ============================================================

export const CANCELLATION_POLICY = {
  fullRefundWindowHours: 24,
  cancellationFeePercent: 20,
} as const;

const DAY = 24 * 60 * 60 * 1000;

/**
 * Bảng tính mẫu cho chế độ bỏ qua đăng nhập (không có Backend) - chỉ để xem giao diện, dựng
 * theo đúng công thức của core cho gói mẫu đang dùng.
 */
export function buildDemoCancellationQuote(
  active: ActivePackage,
  pricePaid: number
): PackageCancellationQuote {
  const expiresAt = new Date(active.expiresAt);
  const totalDays = 30;
  const startsAt = new Date(expiresAt.getTime() - totalDays * DAY);
  const remainingDays = Math.max(0, Math.floor((expiresAt.getTime() - Date.now()) / DAY));
  const refund = Math.floor(
    (pricePaid * remainingDays * (100 - CANCELLATION_POLICY.cancellationFeePercent)) /
      (totalDays * 100)
  );

  return {
    items: [
      {
        userPackageId: 0,
        packageName: active.name,
        pricePaid: pricePaid.toFixed(2),
        purchasedAt: active.purchasedAt,
        startsAt: startsAt.toISOString(),
        expiresAt: active.expiresAt,
        totalDays,
        remainingDays,
        sessionsUsed: 3,
        tier: remainingDays >= 1 ? 'PRORATED' : 'NONE',
        refundAmount: refund.toFixed(2),
      },
    ],
    totalRefund: refund.toFixed(2),
    hasVehicleInLot: false,
    fullRefundWindowHours: CANCELLATION_POLICY.fullRefundWindowHours,
    cancellationFeePercent: CANCELLATION_POLICY.cancellationFeePercent,
    quotedAt: new Date().toISOString(),
  };
}
