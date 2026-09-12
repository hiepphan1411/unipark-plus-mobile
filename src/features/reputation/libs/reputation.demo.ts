import type {
  ReputationEntry,
  ReputationEventType,
} from '../../../shared/services/reputation.service';

// ============================================================
// Nhật ký uy tín mẫu, chỉ dùng ở chế độ bỏ qua đăng nhập.
// Khi chạy thật, dữ liệu lấy từ GET /reputation/me.
// ============================================================

function daysAgo(days: number): string {
  const date = new Date();
  date.setDate(date.getDate() - days);
  return date.toISOString();
}

export const DEMO_REPUTATION_EVENTS: ReputationEntry[] = [
  {
    id: 'demo-1',
    userId: 'bypass-user-001',
    cameraId: null,
    points: 5,
    eventType: 'green_commute',
    evidenceUrl: null,
    reason: null,
    createdAt: daysAgo(2),
  },
  {
    id: 'demo-2',
    userId: 'bypass-user-001',
    cameraId: null,
    points: -3,
    eventType: 'violation_minor',
    evidenceUrl: null,
    reason: null,
    createdAt: daysAgo(9),
  },
  {
    id: 'demo-3',
    userId: 'bypass-user-001',
    cameraId: null,
    points: 2,
    eventType: 'green_commute',
    evidenceUrl: null,
    reason: null,
    createdAt: daysAgo(21),
  },
];

/** Tên hiển thị của loại sự kiện khi bản ghi không kèm lý do cụ thể. */
export function reputationEventTitleKey(eventType: ReputationEventType): string {
  return `reputation.events.${eventType}`;
}
