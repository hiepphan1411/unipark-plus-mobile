import { create } from 'zustand';

// ============================================================
// Quản lý trạng thái Loading Screen toàn cục.
// Chặn người dùng thao tác bấm nút nhiều lần khi API đang xử lý.
// ============================================================

interface LoadingState {
  isLoading: boolean;
  message: string | null;
  pendingCount: number;

  showLoading: (message?: string) => void;
  hideLoading: () => void;
  withLoading: <T>(fn: () => Promise<T>, message?: string) => Promise<T>;
}

export const useLoadingStore = create<LoadingState>((set, get) => ({
  isLoading: false,
  message: null,
  pendingCount: 0,

  showLoading: (message) => {
    set((state) => ({
      isLoading: true,
      message: message ?? state.message ?? null,
      pendingCount: state.pendingCount + 1,
    }));
  },

  hideLoading: () => {
    set((state) => {
      const nextCount = Math.max(0, state.pendingCount - 1);
      return {
        pendingCount: nextCount,
        isLoading: nextCount > 0,
        message: nextCount === 0 ? null : state.message,
      };
    });
  },

  withLoading: async <T>(fn: () => Promise<T>, message?: string): Promise<T> => {
    get().showLoading(message);
    try {
      return await fn();
    } finally {
      get().hideLoading();
    }
  },
}));
