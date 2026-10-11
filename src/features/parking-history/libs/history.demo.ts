import type { ParkingHistoryItem } from '../../../shared/models/user.model';

// ============================================================
// Lịch sử gửi xe mẫu.
//
// unipark-plus-core hiện chỉ có POST /vehicle-checkin/sessions (tạo phiên từ
// cổng), chưa có endpoint liệt kê phiên của một người dùng - khi Backend bổ
// sung thì thay mảng này bằng lời gọi API, giao diện giữ nguyên.
//
// Danh sách cố ý dài hơn một trang để thấy rõ nút "Xem thêm".
// ============================================================

function hoursAgo(hours: number): string {
  const date = new Date();
  date.setHours(date.getHours() - hours);
  return date.toISOString();
}

const PLATE = '59F1-987.65';
const SECOND_PLATE = '59H2-114.09';

export const DEMO_HISTORY: ParkingHistoryItem[] = [
  {
    id: 'demo-1',
    plate: PLATE,
    checkInAt: hoursAgo(3),
    checkOutAt: null,
    fee: null,
    isMonthlyPass: false,
    zone: 'Nhà xe chính',
    slot: 'A-12',
    gateIn: 'GATE_IN_01',
  },
  {
    id: 'demo-2',
    plate: PLATE,
    checkInAt: hoursAgo(28),
    checkOutAt: hoursAgo(19),
    fee: 3000,
    isMonthlyPass: false,
    zone: 'Nhà xe chính',
    slot: 'A-08',
    gateIn: 'GATE_IN_01',
    gateOut: 'GATE_OUT_01',
  },
  {
    id: 'demo-3',
    plate: PLATE,
    checkInAt: hoursAgo(52),
    checkOutAt: hoursAgo(45),
    fee: 0,
    isMonthlyPass: true,
    zone: 'Nhà xe chính',
    slot: 'A-21',
    gateIn: 'GATE_IN_02',
    gateOut: 'GATE_OUT_01',
  },
  {
    id: 'demo-4',
    plate: SECOND_PLATE,
    checkInAt: hoursAgo(76),
    checkOutAt: hoursAgo(69),
    fee: 3000,
    isMonthlyPass: false,
    zone: 'Nhà xe khối X',
    slot: 'B-04',
    gateIn: 'GATE_IN_02',
    gateOut: 'GATE_OUT_02',
  },
  {
    id: 'demo-5',
    plate: PLATE,
    checkInAt: hoursAgo(100),
    checkOutAt: hoursAgo(92),
    fee: 0,
    isMonthlyPass: true,
    zone: 'Nhà xe chính',
    slot: 'A-15',
    gateIn: 'GATE_IN_01',
    gateOut: 'GATE_OUT_01',
  },
  {
    id: 'demo-6',
    plate: PLATE,
    checkInAt: hoursAgo(124),
    checkOutAt: hoursAgo(118),
    fee: 3000,
    isMonthlyPass: false,
    zone: 'Khu giảng viên',
    slot: 'C-02',
    gateIn: 'GATE_IN_03',
    gateOut: 'GATE_OUT_03',
  },
  {
    id: 'demo-7',
    plate: SECOND_PLATE,
    checkInAt: hoursAgo(148),
    checkOutAt: hoursAgo(139),
    fee: 4000,
    isMonthlyPass: false,
    zone: 'Nhà xe khối X',
    slot: 'B-17',
    gateIn: 'GATE_IN_02',
    gateOut: 'GATE_OUT_02',
  },
  {
    id: 'demo-8',
    plate: PLATE,
    checkInAt: hoursAgo(172),
    checkOutAt: hoursAgo(165),
    fee: 0,
    isMonthlyPass: true,
    zone: 'Nhà xe chính',
    slot: 'A-06',
    gateIn: 'GATE_IN_01',
    gateOut: 'GATE_OUT_01',
  },
  {
    id: 'demo-9',
    plate: PLATE,
    checkInAt: hoursAgo(196),
    checkOutAt: hoursAgo(188),
    fee: 3000,
    isMonthlyPass: false,
    zone: 'Nhà xe chính',
    slot: 'A-19',
    gateIn: 'GATE_IN_01',
    gateOut: 'GATE_OUT_02',
  },
  {
    id: 'demo-10',
    plate: SECOND_PLATE,
    checkInAt: hoursAgo(220),
    checkOutAt: hoursAgo(214),
    fee: 3000,
    isMonthlyPass: false,
    zone: 'Nhà xe khối X',
    slot: 'B-09',
    gateIn: 'GATE_IN_02',
    gateOut: 'GATE_OUT_02',
  },
  {
    id: 'demo-11',
    plate: PLATE,
    checkInAt: hoursAgo(244),
    checkOutAt: hoursAgo(236),
    fee: 0,
    isMonthlyPass: true,
    zone: 'Nhà xe chính',
    slot: 'A-11',
    gateIn: 'GATE_IN_01',
    gateOut: 'GATE_OUT_01',
  },
  {
    id: 'demo-12',
    plate: PLATE,
    checkInAt: hoursAgo(268),
    checkOutAt: hoursAgo(259),
    fee: 4000,
    isMonthlyPass: false,
    zone: 'Khu giảng viên',
    slot: 'C-07',
    gateIn: 'GATE_IN_03',
    gateOut: 'GATE_OUT_03',
  },
];

export interface HistorySummary {
  /** Số lượt đã hoàn thành trong tháng hiện tại. */
  trips: number;
  /** Tổng số phút đã gửi xe. */
  minutes: number;
  /** Tổng phí đã trả bằng ví. */
  spent: number;
  /** Số tiền tiết kiệm được nhờ gói tháng (theo biểu phí 3.000đ/lượt). */
  saved: number;
}

const FLAT_FEE_PER_TRIP = 3000;

/** Tổng quan tháng hiện tại, tính từ chính danh sách đang hiển thị (khớp nhãn "Tháng này"). */
export function summarizeHistory(
  items: ParkingHistoryItem[],
  now: Date = new Date()
): HistorySummary {
  return items.reduce<HistorySummary>(
    (acc, item) => {
      const checkIn = new Date(item.checkInAt);
      const inThisMonth =
        checkIn.getFullYear() === now.getFullYear() && checkIn.getMonth() === now.getMonth();
      if (!item.checkOutAt || !inThisMonth) {
        return acc;
      }
      const minutes = Math.round(
        (new Date(item.checkOutAt).getTime() - new Date(item.checkInAt).getTime()) / 60000
      );
      return {
        trips: acc.trips + 1,
        minutes: acc.minutes + Math.max(0, minutes),
        spent: acc.spent + (item.fee ?? 0),
        saved: acc.saved + (item.isMonthlyPass ? FLAT_FEE_PER_TRIP : 0),
      };
    },
    { trips: 0, minutes: 0, spent: 0, saved: 0 }
  );
}

/** Khoảng thời gian giữa vào và ra, tính bằng phút (null khi xe còn trong bãi). */
export function sessionMinutes(item: ParkingHistoryItem): number | null {
  if (!item.checkOutAt) {
    return null;
  }
  return Math.max(
    0,
    Math.round(
      (new Date(item.checkOutAt).getTime() - new Date(item.checkInAt).getTime()) / 60000
    )
  );
}
