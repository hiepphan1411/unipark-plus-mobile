import { useCallback, useState } from 'react';
import type { Dispatch, SetStateAction } from 'react';
import { useFocusEffect } from '@react-navigation/native';
import { rfidCardService } from '../../../shared/services/rfid-card.service';
import { useAuthStore } from '../../../shared/store/auth.store';
import type {
  MyRfidCard,
  MyRfidCardOverview,
  MyRfidCardRequest,
} from '../../../shared/models/user.model';
import { buildDemoRfidOverview } from './rfid-card.demo';

const OPEN_STATUSES: MyRfidCardRequest['status'][] = ['PENDING', 'APPROVED'];

// ============================================================
// Dữ liệu màn Thẻ RFID: tải lại mỗi lần quay về màn (duyệt/cấp thẻ diễn ra ở web quản trị).
// Chế độ bỏ qua đăng nhập dùng dữ liệu mẫu và các thao tác chỉ đổi state tại chỗ.
// ============================================================
export function useMyRfidCards() {
  const isBypassMode = useAuthStore((s) => s.isBypassMode);
  const fullName = useAuthStore((s) => s.user?.fullName ?? null);

  const [overview, setOverview] = useState<MyRfidCardOverview | null>(() =>
    isBypassMode ? buildDemoRfidOverview(fullName) : null
  );
  const [isLoading, setIsLoading] = useState(!isBypassMode);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [loadFailed, setLoadFailed] = useState(false);

  const load = useCallback(async () => {
    if (isBypassMode) {
      return;
    }
    try {
      setOverview(await rfidCardService.getOverview());
      setLoadFailed(false);
    } catch {
      setLoadFailed(true);
    } finally {
      setIsLoading(false);
    }
  }, [isBypassMode]);

  useFocusEffect(
    useCallback(() => {
      void load();
    }, [load])
  );

  const refresh = useCallback(async () => {
    setIsRefreshing(true);
    try {
      await load();
    } finally {
      setIsRefreshing(false);
    }
  }, [load]);

  const lock = useCallback(
    async (card: MyRfidCard, locked: boolean) => {
      if (isBypassMode) {
        patchDemoCard(setOverview, card.id, {
          status: locked ? 'LOCKED' : 'ACTIVE',
          lockedAt: locked ? new Date().toISOString() : null,
        });
        return;
      }
      const updated = locked
        ? await rfidCardService.lock(card.id)
        : await rfidCardService.unlock(card.id);
      setOverview((current) =>
        current
          ? { ...current, cards: current.cards.map((c) => (c.id === updated.id ? updated : c)) }
          : current
      );
    },
    [isBypassMode]
  );

  const reportLost = useCallback(
    async (card: MyRfidCard, note: string) => {
      if (isBypassMode) {
        const now = new Date().toISOString();
        patchDemoCard(setOverview, card.id, { status: 'LOST', lostAt: now, lockedAt: now });
        setOverview((current) =>
          current ? { ...current, canRegister: true, registerBlockedReason: null } : current
        );
        return;
      }
      await rfidCardService.reportLost(card.id, note);
      // Báo mất đổi luôn quyền đăng ký thẻ mới - tải lại cả tổng quan
      await load();
    },
    [isBypassMode, load]
  );

  const register = useCallback(
    async (batchId: string, note: string) => {
      if (isBypassMode) {
        setOverview((current) => {
          if (!current) return current;
          const batch = current.batches.find((b) => b.id === batchId);
          const request: MyRfidCardRequest = {
            id: `demo-request-${Date.now()}`,
            type: current.cards.some((c) => c.status === 'LOST') ? 'REPLACEMENT' : 'NEW',
            status: 'PENDING',
            batch: { id: batchId, name: batch?.name ?? '', pickupInfo: batch?.pickupInfo ?? null },
            note: note.trim() || null,
            rejectReason: null,
            cardLast4: null,
            createdAt: new Date().toISOString(),
            approvedAt: null,
            issuedAt: null,
            rejectedAt: null,
            cancelledAt: null,
          };
          return {
            ...current,
            openRequest: request,
            requests: [request, ...current.requests],
            canRegister: false,
            registerBlockedReason: 'HAS_OPEN_REQUEST',
          };
        });
        return;
      }
      await rfidCardService.register(batchId, note);
      await load();
    },
    [isBypassMode, load]
  );

  const cancelRequest = useCallback(
    async (request: MyRfidCardRequest) => {
      if (isBypassMode) {
        setOverview((current) =>
          current
            ? {
                ...current,
                openRequest: null,
                requests: current.requests.map((r) =>
                  r.id === request.id ? { ...r, status: 'CANCELLED' } : r
                ),
                canRegister: !current.cards.some(
                  (c) => c.status === 'ACTIVE' || c.status === 'LOCKED'
                ),
                registerBlockedReason: current.cards.some(
                  (c) => c.status === 'ACTIVE' || c.status === 'LOCKED'
                )
                  ? 'HAS_USABLE_CARD'
                  : null,
              }
            : current
        );
        return;
      }
      await rfidCardService.cancelRequest(request.id);
      await load();
    },
    [isBypassMode, load]
  );

  const pastRequests =
    overview?.requests.filter((r) => !OPEN_STATUSES.includes(r.status)) ?? [];

  return {
    overview,
    pastRequests,
    isLoading,
    isRefreshing,
    loadFailed,
    refresh,
    lock,
    reportLost,
    register,
    cancelRequest,
  };
}

function patchDemoCard(
  setOverview: Dispatch<SetStateAction<MyRfidCardOverview | null>>,
  cardId: string,
  patch: Partial<MyRfidCard>
) {
  setOverview((current) =>
    current
      ? {
          ...current,
          cards: current.cards.map((c) => (c.id === cardId ? { ...c, ...patch } : c)),
        }
      : current
  );
}
