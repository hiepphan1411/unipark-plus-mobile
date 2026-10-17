import type { MyRfidCardOverview } from '../../../shared/models/user.model';

// ============================================================
// Dữ liệu mẫu cho chế độ bỏ qua đăng nhập (isBypassMode). Chạy thật thì lấy từ
// GET /rfid-cards/me. Thao tác (khoá, báo mất, đăng ký) chỉ đổi state tại chỗ.
// ============================================================

const DAY = 24 * 60 * 60 * 1000;

export function buildDemoRfidOverview(holderName: string | null): MyRfidCardOverview {
  const now = Date.now();
  return {
    holderName,
    cards: [
      {
        id: 'demo-card-1',
        last4: 'C3D4',
        status: 'ACTIVE',
        issuedAt: new Date(now - 40 * DAY).toISOString(),
        lockedAt: null,
        lostAt: null,
      },
    ],
    openRequest: null,
    requests: [],
    batches: [
      {
        id: 'demo-batch-1',
        name: 'Đợt 2 - Học kỳ 1',
        description: null,
        registrationStartAt: new Date(now - 3 * DAY).toISOString(),
        registrationEndAt: new Date(now + 11 * DAY).toISOString(),
        pickupInfo: 'Phòng quản lý bãi xe, 8h-16h các ngày trong tuần',
        capacity: 200,
        remaining: 64,
        status: 'OPEN',
      },
      {
        id: 'demo-batch-2',
        name: 'Đợt 3 - Học kỳ 1',
        description: null,
        registrationStartAt: new Date(now + 20 * DAY).toISOString(),
        registrationEndAt: new Date(now + 34 * DAY).toISOString(),
        pickupInfo: null,
        capacity: null,
        remaining: null,
        status: 'UPCOMING',
      },
    ],
    canRegister: false,
    registerBlockedReason: 'HAS_USABLE_CARD',
  };
}
