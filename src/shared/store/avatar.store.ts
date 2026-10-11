import { create } from 'zustand';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { avatarService } from '../services/avatar.service';
import { useAuthStore } from './auth.store';

// ============================================================
// Ảnh đại diện theo từng tài khoản trên máy này (khoá bằng id người dùng), để đăng xuất rồi
// đăng nhập tài khoản khác không hiện nhầm ảnh. Chỉ lưu đường dẫn file - ảnh nằm ở thư mục
// tài liệu của app (xem avatar.service.ts).
// ============================================================

const STORAGE_KEY = '@unipark_avatars';

interface AvatarState {
  byUser: Record<string, string>;
  isHydrated: boolean;
  hydrate: () => Promise<void>;
  /** Lưu ảnh vừa chọn làm ảnh đại diện mới, xoá file ảnh cũ. */
  setAvatar: (userKey: string, sourceUri: string) => Promise<void>;
  removeAvatar: (userKey: string) => void;
}

function persist(byUser: Record<string, string>): void {
  AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(byUser)).catch(() => {});
}

export const useAvatarStore = create<AvatarState>((set, get) => ({
  byUser: {},
  isHydrated: false,

  hydrate: async () => {
    try {
      const raw = await AsyncStorage.getItem(STORAGE_KEY);
      set({ byUser: raw ? (JSON.parse(raw) as Record<string, string>) : {} });
    } catch {
      set({ byUser: {} });
    } finally {
      set({ isHydrated: true });
    }
  },

  setAvatar: async (userKey, sourceUri) => {
    const previous = get().byUser[userKey];
    const savedUri = await avatarService.save(userKey, sourceUri);
    const byUser = { ...get().byUser, [userKey]: savedUri };
    set({ byUser });
    persist(byUser);
    if (previous && previous !== savedUri) {
      avatarService.remove(previous);
    }
  },

  removeAvatar: (userKey) => {
    const previous = get().byUser[userKey];
    if (!previous) {
      return;
    }
    const byUser = { ...get().byUser };
    delete byUser[userKey];
    set({ byUser });
    persist(byUser);
    avatarService.remove(previous);
  },
}));

/** Khoá ảnh đại diện của tài khoản đang đăng nhập (null khi chưa đăng nhập). */
export function useCurrentUserKey(): string | null {
  return useAuthStore((s) => (s.user ? String(s.user.id) : null));
}

/** URI ảnh đại diện của tài khoản đang đăng nhập, null nếu chưa đặt. */
export function useCurrentAvatarUri(): string | null {
  const userKey = useCurrentUserKey();
  return useAvatarStore((s) => (userKey ? (s.byUser[userKey] ?? null) : null));
}
