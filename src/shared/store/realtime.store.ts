import { create } from 'zustand';

interface RealtimeState {
  /**
   * Tăng mỗi khi BE báo xe vào/ra bãi. Màn hình nào hiển thị phiên đỗ thì theo dõi số này
   * trong dependency của effect để tự tải lại - không cần biết sự kiện đến từ socket hay push.
   */
  sessionVersion: number;
  bumpSession: () => void;
  /** Tăng khi bãi xe cập nhật báo mất xe - màn Báo mất xe tự tải lại */
  lostReportsVersion: number;
  bumpLostReports: () => void;
}

export const useRealtimeStore = create<RealtimeState>((set) => ({
  sessionVersion: 0,
  bumpSession: () => set((s) => ({ sessionVersion: s.sessionVersion + 1 })),
  lostReportsVersion: 0,
  bumpLostReports: () => set((s) => ({ lostReportsVersion: s.lostReportsVersion + 1 })),
}));
