import type { ActivePackage, PricingRule, ServicePackage } from '../../../shared/models/user.model';

export interface PackageOffer extends ServicePackage {
  /** Khoá i18n của các quyền lợi hiện dưới dạng danh sách tích xanh. */
  featureKeys: string[];
  /** Gói được gợi ý, hiện nhãn "PHỔ BIẾN". */
  popular?: boolean;
}

const FEATURE_KEYS = [
  'wallet.features.unlimited',
  'wallet.features.noQueue',
  'wallet.features.priority',
  'wallet.features.support',
];

export const DEMO_PACKAGES: PackageOffer[] = [
  {
    id: 1,
    name: 'Gói tháng Sinh viên',
    price: '50000',
    durationDays: 30,
    featureKeys: FEATURE_KEYS.slice(0, 3),
    popular: true,
  },
  {
    id: 2,
    name: 'Gói học kỳ',
    price: '220000',
    durationDays: 120,
    featureKeys: FEATURE_KEYS,
  },
  {
    id: 3,
    name: 'Gói tuần linh hoạt',
    price: '15000',
    durationDays: 7,
    featureKeys: FEATURE_KEYS.slice(0, 2),
  },
];

/**
 * Gói lấy từ API: có mô tả do Admin nhập thì hiện mô tả, chưa có thì bù danh sách quyền lợi
 * mặc định để thẻ đăng ký không trống.
 */
export function toPackageOffer(servicePackage: ServicePackage, index: number): PackageOffer {
  const featureCount = Math.min(FEATURE_KEYS.length, 2 + (index % 3));
  return {
    ...servicePackage,
    featureKeys: servicePackage.description ? [] : FEATURE_KEYS.slice(0, featureCount),
    popular: index === 0,
  };
}

/** Gói đang dùng ở chế độ bỏ qua đăng nhập - chạy thật thì lấy từ GET /payment/packages/me. */
export const DEMO_ACTIVE_PACKAGE: ActivePackage = {
  userPackageId: 1,
  packageId: 1,
  name: 'Gói tháng Sinh viên',
  purchasedAt: new Date().toISOString(),
  activeCount: 1,
  autoRenew: true,
  renewable: false,
  daysLeft: 6,
  expiresAt: (() => {
    const date = new Date();
    date.setDate(date.getDate() + 6);
    return date.toISOString();
  })(),
};

/** Biểu giá ở chế độ bỏ qua đăng nhập - chạy thật thì lấy từ GET /config/pricing-rules. */
export const DEMO_PRICING: PricingRule = {
  id: 1,
  basePrice: 3000,
  overnightPenalty: 15000,
  effectiveFrom: null,
  status: 'ACTIVE',
};
