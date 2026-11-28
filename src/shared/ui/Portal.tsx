import React, { useEffect, useId, useRef } from 'react';
import { BackHandler } from 'react-native';
import { create } from 'zustand';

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
