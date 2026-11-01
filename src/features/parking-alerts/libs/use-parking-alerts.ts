import { useCallback, useEffect, useState } from 'react';
import { useFocusEffect } from '@react-navigation/native';
import {
  parkingAlertService,
  type ParkingAlert,
  type ParkingAlertDetail,
  type RecheckResult,
} from '../../../shared/services/parking-alert.service';
import { useAuthStore } from '../../../shared/store/auth.store';
import { demoParkingAlerts } from './parking-alerts.demo';

// Khi đang có cảnh báo mở, hỏi lại định kỳ để thấy ngay lúc hệ thống ghi nhận "đã chỉnh" / "đã trừ điểm"
const POLL_OPEN_MS = 10_000;

// ============================================================
// Dữ liệu màn Cảnh báo đậu xe: cảnh báo đang mở, lịch sử, chi tiết cảnh báo đang xem
// ============================================================
export function useParkingAlerts(focusId: string | null) {
  const isBypassMode = useAuthStore((s) => s.isBypassMode);
  const [open, setOpen] = useState<ParkingAlert[]>([]);
  const [history, setHistory] = useState<ParkingAlert[]>([]);
  const [detail, setDetail] = useState<ParkingAlertDetail | null>(null);
  const [isLoading, setIsLoading] = useState(!isBypassMode);

  const load = useCallback(async () => {
    if (isBypassMode) {
      const demo = demoParkingAlerts();
      setOpen(demo.open);
      setHistory(demo.history);
      setIsLoading(false);
      return;
    }
    const [openRes, historyRes] = await Promise.allSettled([
      parkingAlertService.listOpen(),
      parkingAlertService.listMine(1, 30),
    ]);
    if (openRes.status === 'fulfilled') setOpen(openRes.value);
    if (historyRes.status === 'fulfilled') setHistory(historyRes.value.items);
    setIsLoading(false);
  }, [isBypassMode]);

  useFocusEffect(
    useCallback(() => {
      void load();
    }, [load])
  );

  useEffect(() => {
    if (isBypassMode || open.length === 0) return;
    const timer = setInterval(() => void load(), POLL_OPEN_MS);
    return () => clearInterval(timer);
  }, [isBypassMode, open.length, load]);

  // Ảnh minh chứng chỉ có ở API chi tiết (nặng) - tải riêng cho cảnh báo đang xem
  const shownId = focusId ?? open[0]?.id ?? null;
  const shownStatus = [...open, ...history].find((a) => a.id === shownId)?.status;
  useEffect(() => {
    if (!shownId || isBypassMode) {
      setDetail(null);
      return;
    }
    let cancelled = false;
    void parkingAlertService
      .detail(shownId)
      .then((d) => !cancelled && setDetail(d))
      .catch(() => !cancelled && setDetail(null));
    return () => {
      cancelled = true;
    };
  }, [shownId, shownStatus, isBypassMode]);

  const recheck = useCallback(
    async (id: string): Promise<RecheckResult> => {
      if (isBypassMode) {
        return { violation: open[0], aligned: false, currentDTheta: 21, message: null };
      }
      const result = await parkingAlertService.recheck(id);
      await load();
      return result;
    },
    [isBypassMode, load, open]
  );

  return { open, history, detail, shownId, isLoading, reload: load, recheck };
}
