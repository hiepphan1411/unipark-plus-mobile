import type { PhoneTapResult } from '../../../shared/models/user.model';

export const DEMO_PLATE = '59F1-987.65';
/** Thời gian giả lập một lượt camera + AI sau khi đầu đọc nhận mã. */
export const DEMO_PROCESSING_MS = 1800;
export const DEMO_TTL_SECONDS = 60;

/** Mã lượt chạm giả (32 ký tự hex) để thẻ giả lập có gì đưa cho đầu đọc. */
export function buildDemoToken(): string {
  return Array.from({ length: 32 }, () => Math.floor(Math.random() * 16).toString(16)).join('');
}

export function buildDemoTapResult(plate: string): PhoneTapResult {
  return {
    outcome: 'MATCHED',
    direction: 'entry',
    attemptCount: 0,
    requiresGuard: false,
    detectedPlate: plate,
    session: {
      id: 'demo-session',
      plate,
      entryTime: new Date().toISOString(),
      exitTime: null,
      durationMinutes: null,
      fee: null,
      paymentMethod: null,
      coveredByPackage: false,
    },
  };
}
