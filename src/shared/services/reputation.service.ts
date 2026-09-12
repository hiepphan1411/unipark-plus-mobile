import { http } from './http.service';
import { API_ENDPOINTS } from '../constants/api.constants';

// ============================================================
// Nhật ký uy tín. Điểm tổng lấy từ hồ sơ người dùng (/auth/me),
// endpoint này chỉ trả các sự kiện cộng/trừ điểm.
// ============================================================

export type ReputationEventType =
  | 'violation_minor'
  | 'violation_moderate'
  | 'violation_severe'
  | 'fraud_suspected'
  | 'green_commute';

export interface ReputationEntry {
  id: string;
  userId: number | string;
  cameraId: string | null;
  points: number;
  eventType: ReputationEventType;
  evidenceUrl: string | null;
  reason: string | null;
  createdAt: string;
}

export const reputationService = {
  async listMyEvents(): Promise<ReputationEntry[]> {
    const res = await http.get<ReputationEntry[]>(`${API_ENDPOINTS.REPUTATION}/me`);
    return res.data;
  },
};
