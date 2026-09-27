import type {
  HomeAttention,
  ParkingSessionSummary,
  ParkingZone,
} from '../../../shared/models/user.model';

// ============================================================
// Số liệu mẫu cho chế độ bỏ qua đăng nhập (isBypassMode) - chạy thật thì use-home-data lấy từ
// API. Riêng sức chứa từng khu (DEMO_ZONES) và số thẻ RFID: BE chưa có endpoint cho người dùng
// nên khi chạy thật hai khối này được ẩn/để trống thay vì hiện số giả.
// ============================================================

export const DEMO_SESSION: ParkingSessionSummary = {
  id: 'demo-session',
  plate: '59F1-987.65',
  entryTime: new Date(Date.now() - 192 * 60_000).toISOString(),
  coveredByPackage: false,
  slot: 'A-12',
  zone: 'Cụm Khối A',
  gate: 'GATE_IN_01',
  checkInTime: '08:15:30',
  durationMinutes: 192,
  estimatedFee: 4000,
};

export const DEMO_ZONES: ParkingZone[] = [
  { id: 'A', name: 'Khu A · Nhà xe chính', used: 412, total: 500 },
  { id: 'B', name: 'Khu B · Khối X', used: 168, total: 400 },
  { id: 'C', name: 'Khu C · Giảng viên', used: 58, total: 120 },
];

export const DEMO_METRICS = {
  tripsThisMonth: 23,
  reminders: 1,
  rfidCards: 2,
  walletChangeToday: 200000,
};

export const DEMO_ATTENTION: HomeAttention = {
  violation: { titleKey: 'reputation.events.VIOLATION_MINOR', time: '14:20', points: -3 },
  packageDaysLeft: 2,
  packageAutoRenew: true,
};

/** Số dư hiển thị khi chạy ở chế độ bỏ qua đăng nhập (chưa có Backend). */
export const DEMO_WALLET_BALANCE = 150000;
