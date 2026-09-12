import type { ParkingHistoryItem } from '../../../shared/models/user.model';

// ============================================================
// Lịch sử gửi xe mẫu.
// unipark-plus-core hiện chỉ có POST /vehicle-checkin/sessions (tạo phiên từ cổng),
// chưa có endpoint liệt kê phiên của một người dùng - khi Backend bổ sung thì thay
// mảng này bằng lời gọi API, giao diện giữ nguyên.
// ============================================================

function hoursAgo(hours: number): string {
  const date = new Date();
  date.setHours(date.getHours() - hours);
  return date.toISOString();
}

export const DEMO_HISTORY: ParkingHistoryItem[] = [
  {
    id: 'demo-1',
    plate: '59F1-987.65',
    checkInAt: hoursAgo(3),
    checkOutAt: null,
    fee: null,
    isMonthlyPass: false,
  },
  {
    id: 'demo-2',
    plate: '59F1-987.65',
    checkInAt: hoursAgo(28),
    checkOutAt: hoursAgo(19),
    fee: 3000,
    isMonthlyPass: false,
  },
  {
    id: 'demo-3',
    plate: '59F1-987.65',
    checkInAt: hoursAgo(52),
    checkOutAt: hoursAgo(45),
    fee: 0,
    isMonthlyPass: true,
  },
];
