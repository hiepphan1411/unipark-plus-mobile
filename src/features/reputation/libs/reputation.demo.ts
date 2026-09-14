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
  {
    id: 'demo-4',
    userId: 'bypass-user-001',
    cameraId: null,
    points: 3,
    eventType: 'green_commute',
    evidenceUrl: null,
    reason: null,
    createdAt: daysAgo(34),
  },
];

/** Tên hiển thị của loại sự kiện khi bản ghi không kèm lý do cụ thể. */
export function reputationEventTitleKey(eventType: ReputationEventType): string {
  return `reputation.events.${eventType}`;
}

export const MAX_REPUTATION_SCORE = 100;

interface RankStep {
  /** Điểm tối thiểu để đạt hạng này. */
  min: number;
  labelKey: string;
}

/** Bốn bậc uy tín, xếp từ cao xuống thấp để tra bằng find. */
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

export interface ReputationSummary {
  earned: number;
  lost: number;
  /** Số ngày kể từ lần trừ điểm gần nhất. */
  streakDays: number;
}

export function summarizeReputation(events: ReputationEntry[]): ReputationSummary {
  const earned = events
    .filter((event) => event.points > 0)
    .reduce((sum, event) => sum + event.points, 0);
  const lost = events
    .filter((event) => event.points < 0)
    .reduce((sum, event) => sum + Math.abs(event.points), 0);

  const lastViolation = events
    .filter((event) => event.points < 0)
    .map((event) => new Date(event.createdAt).getTime())
    .sort((a, b) => b - a)[0];

  const streakDays = lastViolation
    ? Math.max(0, Math.round((Date.now() - lastViolation) / 86_400_000))
    : 0;

  return { earned, lost, streakDays };
}
