import React, { useEffect, useId, useRef } from 'react';
import { BackHandler } from 'react-native';
import { create } from 'zustand';

// ============================================================
// Portal tối giản: nội dung khai ở bất kỳ màn nào được vẽ ở <PortalHost/> đặt sát gốc app,
// nằm đè lên điều hướng và thanh tab. Mọi lớp phủ (bảng trượt, bảng thông báo, xem ảnh) đều
// đi qua đây thay vì Modal: PortalHost nằm trong ThemeProvider nên nhận đúng biến màu của
// chế độ sáng/tối ở mọi nền tảng (Modal trên web vẽ ra ngoài cây DOM của ThemeProvider và
// rơi về bảng màu sáng mặc định).
//
// Lý do không dùng Modal cho bảng trượt: từ Expo SDK 54 Android chạy edge-to-edge, cửa sổ
// Modal không còn tự co khi bàn phím mở và sự kiện bàn phím của RN chỉ phát từ cửa sổ chính,
// nên ô nhập trong Modal bị bàn phím che mà JS không hay biết. Vẽ ở cửa sổ chính thì nhận
// được sự kiện bàn phím và tự đẩy bảng lên.
//
// Nội dung trong portal nhận context của nơi đặt PortalHost (theme, safe area, react-query),
// KHÔNG nhận context điều hướng của màn đã khai nó - đừng gọi useNavigation trong đó.
// Màn trình bày kiểu native modal của iOS (presentation: 'modal') nằm trên cả PortalHost,
// nên không mở bảng trượt từ những màn đó.
// ============================================================

interface PortalEntry {
  key: string;
  node: React.ReactNode;
}

interface PortalState {
  entries: PortalEntry[];
  mount: (key: string, node: React.ReactNode) => void;
  unmount: (key: string) => void;
}

const usePortalStore = create<PortalState>((set) => ({
  entries: [],
  mount: (key, node) =>
    set((state) => {
      const index = state.entries.findIndex((entry) => entry.key === key);
      if (index === -1) {
        return { entries: [...state.entries, { key, node }] };
      }
      // Giữ nguyên vị trí để React không dựng lại cây con (mất chữ đang gõ, mất trạng thái).
      const entries = [...state.entries];
      entries[index] = { key, node };
      return { entries };
    }),
  unmount: (key) =>
    set((state) => ({ entries: state.entries.filter((entry) => entry.key !== key) })),
}));

export function Portal({ children }: { children: React.ReactNode }) {
  const key = useId();
  const mount = usePortalStore((s) => s.mount);
  const unmount = usePortalStore((s) => s.unmount);

  useEffect(() => {
    mount(key, children);
  }, [key, children, mount]);

  useEffect(() => () => unmount(key), [key, unmount]);

  return null;
}

/** Lớp phủ không nằm trong Modal nên phải tự bắt nút Back của Android khi đang mở. */
export function useHardwareBack(enabled: boolean, onBack: () => void): void {
  const onBackRef = useRef(onBack);
  onBackRef.current = onBack;

  useEffect(() => {
    if (!enabled) {
      return;
    }
    const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
      onBackRef.current();
      return true;
    });
    return () => subscription.remove();
  }, [enabled]);
}

export function PortalHost() {
  const entries = usePortalStore((s) => s.entries);

  return (
    <>
      {entries.map((entry) => (
        <React.Fragment key={entry.key}>{entry.node}</React.Fragment>
      ))}
    </>
  );
}
