import type {
  ReputationComplaint,
  ReputationEntry,
  ReputationEventType,
  ReputationSummary,
} from '../../../shared/services/reputation.service';

// ============================================================
// Dữ liệu mẫu, chỉ dùng ở chế độ bỏ qua đăng nhập.
// Khi chạy thật lấy từ GET /reputation/me, /reputation/me/history, /reputation/complaints/me.
// ============================================================

function daysAgo(days: number): string {
  const date = new Date();
  date.setDate(date.getDate() - days);
  return date.toISOString();
}

export const DEMO_REPUTATION_SUMMARY: ReputationSummary = {
  diemUyTin: 91,
  nhanTinhTrang: 'Xuất sắc',
  soNgayThongKe: 30,
  viPham: { mucNhe: 1, mucTrungBinh: 1, mucNghiemTrong: 0 },
};

export const DEMO_REPUTATION_EVENTS: ReputationEntry[] = [
  {
    id: 'demo-1',
    loaiSuKien: 'CHECKIN_CLEAN',
    nhanSuKien: 'Gửi xe đúng quy định',
    diemAnhHuong: 1,
    diemTruocKhi: 90,
    diemSauKhi: 91,
    anhMinhChung: null,
    ghiChu: null,
    thoiGian: daysAgo(1),
  },
  {
    id: 'demo-2',
    loaiSuKien: 'VIOLATION_MODERATE',
    nhanSuKien: 'Vi phạm mức 2 (trung bình)',
    diemAnhHuong: -7,
    diemTruocKhi: 97,
    diemSauKhi: 90,
    anhMinhChung: null,
    ghiChu:
      'Camera khu B ghi nhận xe đỗ lấn sang ô B-14 bên cạnh hơn 20 phút trong giờ cao điểm, bảo vệ đã nhắc qua loa nhưng xe chưa được dời đi.',
    thoiGian: daysAgo(6),
  },
  {
    id: 'demo-3',
    loaiSuKien: 'VIOLATION_MINOR',
    nhanSuKien: 'Vi phạm mức 1 (nhẹ)',
    diemAnhHuong: -3,
    diemTruocKhi: 100,
    diemSauKhi: 97,
    anhMinhChung: null,
    ghiChu: 'Bánh trước vượt vạch kẻ ô A-12 khoảng 30 cm.',
    thoiGian: daysAgo(12),
  },
];

export const DEMO_REPUTATION_COMPLAINTS: ReputationComplaint[] = [
  {
    id: 'demo-complaint-1',
    suKienGocId: 'demo-3',
    lyDoKhieuNai: 'Xe tôi đậu đúng ô, camera bị che khuất',
    anhDinhKem: null,
    trangThai: 'PENDING',
    ketQua: null,
    thoiGianGui: daysAgo(11),
    thoiGianXuLy: null,
    suKienGoc: DEMO_REPUTATION_EVENTS[2],
  },
];

/** Tên hiển thị của loại sự kiện theo ngôn ngữ app. */
export function reputationEventTitleKey(eventType: ReputationEventType): string {
  return `reputation.events.${eventType}`;
}

export const MAX_REPUTATION_SCORE = 100;

interface RankStep {
  /** Điểm tối thiểu để đạt hạng này. */
  min: number;
  labelKey: string;
}

/** Bốn bậc uy tín khớp ngưỡng BE (90/70/50), xếp từ cao xuống thấp để tra bằng find. */
const RANKS: RankStep[] = [
  { min: 90, labelKey: 'reputation.rankExcellent' },
  { min: 70, labelKey: 'reputation.rankGood' },
  { min: 50, labelKey: 'reputation.rankFair' },
  { min: 0, labelKey: 'reputation.rankLow' },
];

export interface RankInfo {
  labelKey: string;
  /** Hạng kế tiếp và số điểm còn thiếu; null khi đã ở hạng cao nhất. */
  next: { labelKey: string; missing: number } | null;
}

export function resolveRank(score: number): RankInfo {
  const index = RANKS.findIndex((rank) => score >= rank.min);
  const current = RANKS[index === -1 ? RANKS.length - 1 : index];
  const higher = index > 0 ? RANKS[index - 1] : null;

  return {
    labelKey: current.labelKey,
    next: higher ? { labelKey: higher.labelKey, missing: higher.min - score } : null,
  };
}
