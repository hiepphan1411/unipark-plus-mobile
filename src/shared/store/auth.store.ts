import { create } from 'zustand';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { authService } from '../services/auth.service';
import { ACCESS_TOKEN_KEY, REFRESH_TOKEN_KEY } from '../services/http.service';
import {
  getActiveBaseUrl,
  resetActiveBaseUrl,
  setActiveBaseUrl,
} from '../constants/api.constants';
import type { AuthSession, LoginResult, User } from '../models/user.model';

// ============================================================
// Trạng thái đăng nhập của app.
// Chế độ "bypass" giữ lại để chạy demo/giao diện khi chưa bật Backend.
// ============================================================

export const BYPASS_TOKEN = 'mock-token-bypass';

export const MOCK_BYPASS_USER: User = {
  id: 'bypass-user-001',
  email: 'an.nguyen@student.iuh.edu.vn',
  role: 'student',
  fullName: 'Nguyễn Văn An',
  phoneNumber: '0987654321',
  gender: 'male',
  dateOfBirth: '2004-05-17',
  reputationPoint: 92,
  emailVerified: true,
  createdAt: new Date().toISOString(),
};

interface AuthState {
  user: User | null;
  isAuthenticated: boolean;
  /** true trong lúc khôi phục phiên lúc mở app. */
  isInitializing: boolean;
  /** true trong lúc gọi API đăng nhập/đăng ký. */
  isSubmitting: boolean;
  serverUrl: string;
  isBypassMode: boolean;

  initialize: () => Promise<void>;
  setBypassMode: (bypass: boolean) => void;
  loginBypass: () => Promise<void>;
  login: (email: string, password: string) => Promise<LoginResult>;
  /**
   * Nhận phiên từ các luồng kết thúc bằng đăng nhập (đăng ký, đặt lại mật khẩu, OTP thiết bị).
   * activate=false dùng cho luồng đăng ký: token đã lưu nên gọi API được ngay, nhưng chưa
   * bật isAuthenticated để RootNavigator không cắt ngang các bước onboarding còn lại.
   */
  applySession: (session: AuthSession, activate?: boolean) => Promise<void>;
  /** Bật phiên đã nhận trước đó - gọi ở cuối luồng đăng ký. */
  activateSession: () => void;
  /** Tab sẽ mở đầu tiên sau khi đăng ký xong (vd người dùng chọn xem gói tháng). */
  onboardingTarget: 'Wallet' | null;
  setOnboardingTarget: (target: 'Wallet' | null) => void;
  refreshUser: () => Promise<void>;
  /** Màn Sổ uy tín vừa tải điểm mới - cập nhật tại chỗ để Home/Hồ sơ khớp, không gọi lại /auth/me */
  setReputationPoint: (points: number) => void;
  logout: () => Promise<void>;
  updateServerUrl: (newUrl: string) => void;
  /** Quay về máy chủ mặc định (DEFAULT_BACKEND_URL). */
  resetServerUrl: () => void;
}

async function persistTokens(session: {
  accessToken: string;
  refreshToken?: string;
}): Promise<void> {
  await AsyncStorage.setItem(ACCESS_TOKEN_KEY, session.accessToken);
  if (session.refreshToken) {
    await AsyncStorage.setItem(REFRESH_TOKEN_KEY, session.refreshToken);
  }
}

export const useAuthStore = create<AuthState>((set, get) => ({
  user: null,
  isAuthenticated: false,
  isInitializing: true,
  isSubmitting: false,
  serverUrl: getActiveBaseUrl(),
  isBypassMode: false,

  initialize: async () => {
    set({ isInitializing: true });
    try {
      const token = await AsyncStorage.getItem(ACCESS_TOKEN_KEY);
      if (token === BYPASS_TOKEN) {
        set({ user: MOCK_BYPASS_USER, isAuthenticated: true, isBypassMode: true });
      } else if (token) {
        const user = await authService.getMe();
        set({ user, isAuthenticated: true });
      } else {
        set({ user: null, isAuthenticated: false });
      }
    } catch {
      await AsyncStorage.multiRemove([ACCESS_TOKEN_KEY, REFRESH_TOKEN_KEY]);
      set({ user: null, isAuthenticated: false });
    } finally {
      set({ isInitializing: false, serverUrl: getActiveBaseUrl() });
    }
  },

  setBypassMode: (isBypassMode) => set({ isBypassMode }),

  loginBypass: async () => {
    await AsyncStorage.setItem(ACCESS_TOKEN_KEY, BYPASS_TOKEN);
    set({ user: MOCK_BYPASS_USER, isAuthenticated: true, isBypassMode: true });
  },

  login: async (email, password) => {
    if (get().isBypassMode) {
      await get().loginBypass();
      return {
        status: 'SUCCESS',
        user: MOCK_BYPASS_USER,
        accessToken: BYPASS_TOKEN,
        refreshToken: BYPASS_TOKEN,
      };
    }

    set({ isSubmitting: true });
    try {
      const result = await authService.login(email, password);
      if (result.status === 'SUCCESS') {
        await persistTokens(result);
        set({ user: result.user, isAuthenticated: true });
      }
      return result;
    } finally {
      set({ isSubmitting: false });
    }
  },

  applySession: async (session, activate = true) => {
    await persistTokens(session);
    // Phiên thiếu hồ sơ (OTP thiết bị mới) thì hỏi /auth/me luôn, để trang chủ có tên ngay
    // chứ không hiện tạm "Sinh viên" tới lần làm mới đầu tiên.
    const user = session.user ?? (await authService.getMe().catch(() => null));
    set({
      user,
      isAuthenticated: activate,
      isBypassMode: false,
    });
  },

  activateSession: () => set({ isAuthenticated: true }),

  onboardingTarget: null,
  setOnboardingTarget: (onboardingTarget) => set({ onboardingTarget }),

  refreshUser: async () => {
    if (get().isBypassMode) {
      return;
    }
    try {
      const user = await authService.getMe();
      set({ user });
    } catch {
      // Giữ nguyên thông tin cũ nếu không gọi được - interceptor 401 sẽ lo phần hết phiên.
    }
  },

  setReputationPoint: (reputationPoint) => {
    const user = get().user;
    if (user) {
      set({ user: { ...user, reputationPoint } });
    }
  },

  logout: async () => {
    try {
      const token = await AsyncStorage.getItem(ACCESS_TOKEN_KEY);
      if (token && token !== BYPASS_TOKEN) {
        await authService.logout();
      }
    } catch {
      // Đăng xuất phía server thất bại thì vẫn xoá phiên phía máy.
    } finally {
      await AsyncStorage.multiRemove([ACCESS_TOKEN_KEY, REFRESH_TOKEN_KEY]);
      set({ user: null, isAuthenticated: false });
    }
  },

  updateServerUrl: (newUrl) => {
    setActiveBaseUrl(newUrl);
    set({ serverUrl: getActiveBaseUrl() });
  },

  resetServerUrl: () => {
    resetActiveBaseUrl();
    set({ serverUrl: getActiveBaseUrl() });
  },
}));

export const selectUser = (s: AuthState) => s.user;
export const selectIsAuthenticated = (s: AuthState) => s.isAuthenticated;
