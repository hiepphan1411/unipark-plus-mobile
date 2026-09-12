import type {
  ParkingSessionSummary,
  ParkingZone,
} from '../../../shared/models/user.model';

// ============================================================
// Số liệu mẫu cho những khối chưa có API ở unipark-plus-core.
// Tách riêng ra đây để khi Backend bổ sung endpoint thì chỉ cần thay
// nguồn dữ liệu trong use-home-data, không phải sửa giao diện.
//
// Đã có API: ví điện tử, danh sách xe, hồ sơ người dùng.
// Chưa có API: phiên đỗ đang diễn ra, sức chứa từng khu, nhắc nhở vi phạm.
// ============================================================

export const DEMO_SESSION: ParkingSessionSummary = {
  plate: '59F1-987.65',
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

export const DEMO_ATTENTION = {
  violationLevel: 1,
  violationTime: '14:20',
  violationPoints: -3,
  packageDaysLeft: 6,
};

/** Số dư hiển thị khi chạy ở chế độ bỏ qua đăng nhập (chưa có Backend). */
export const DEMO_WALLET_BALANCE = 150000;
