import { useCallback, useMemo, useState } from 'react';
import { useFocusEffect } from '@react-navigation/native';
import {
  reputationService,
  type ReputationComplaint,
  type ReputationEntry,
  type ReputationSummary,
} from '../../../shared/services/reputation.service';
import { useAuthStore } from '../../../shared/store/auth.store';
import {
  DEMO_REPUTATION_COMPLAINTS,
  DEMO_REPUTATION_EVENTS,
  DEMO_REPUTATION_SUMMARY,
} from './reputation.demo';

const PAGE_SIZE = 20;

// ============================================================
// Dữ liệu màn Sổ uy tín: tóm tắt điểm, lịch sử phân trang, khiếu nại của tôi
// ============================================================
export function useReputation() {
  const isBypassMode = useAuthStore((s) => s.isBypassMode);
  const setReputationPoint = useAuthStore((s) => s.setReputationPoint);

  const [summary, setSummary] = useState<ReputationSummary | null>(null);
  const [events, setEvents] = useState<ReputationEntry[]>([]);
  const [complaints, setComplaints] = useState<ReputationComplaint[]>([]);
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  // Lần tải đầu chưa xong: màn giữ chỗ thay vì báo "chưa có nhật ký" rồi mới hiện danh sách
  const [isLoading, setIsLoading] = useState(!isBypassMode);

  const load = useCallback(async () => {
    if (isBypassMode) {
      setSummary(DEMO_REPUTATION_SUMMARY);
      setEvents(DEMO_REPUTATION_EVENTS);
      setComplaints(DEMO_REPUTATION_COMPLAINTS);
      setTotal(DEMO_REPUTATION_EVENTS.length);
      return;
    }
    // Ba nguồn độc lập - một nguồn lỗi không làm trống cả màn
    const [summaryRes, historyRes, complaintsRes] = await Promise.allSettled([
      reputationService.getSummary(),
      reputationService.getHistory(1, PAGE_SIZE),
      reputationService.listMyComplaints(),
    ]);
    if (summaryRes.status === 'fulfilled') {
      setSummary(summaryRes.value);
      // Đồng bộ điểm vào hồ sơ để Home/Hồ sơ không hiện số cũ
      setReputationPoint(summaryRes.value.diemUyTin);
    }
    if (historyRes.status === 'fulfilled') {
      setEvents(historyRes.value.items);
      setTotal(historyRes.value.total);
      setPage(1);
    }
    if (complaintsRes.status === 'fulfilled') setComplaints(complaintsRes.value.items);
    setIsLoading(false);
  }, [isBypassMode, setReputationPoint]);

  // Không giữ socket cho SV/GV: vi phạm/kết quả khiếu nại đã có push, mở lại màn là thấy số mới
  useFocusEffect(
    useCallback(() => {
      void load();
    }, [load])
  );

  const loadMore = useCallback(async () => {
    if (isBypassMode || isLoadingMore || events.length >= total) return;
    setIsLoadingMore(true);
    try {
      const next = await reputationService.getHistory(page + 1, PAGE_SIZE);
      // Sự kiện mới ghi giữa 2 lần tải làm lệch offset trang - bỏ các dòng đã có
      setEvents((prev) => {
        const seen = new Set(prev.map((item) => item.id));
        return [...prev, ...next.items.filter((item) => !seen.has(item.id))];
      });
      setTotal(next.total);
      setPage(page + 1);
    } finally {
      setIsLoadingMore(false);
    }
  }, [isBypassMode, isLoadingMore, events.length, total, page]);

  const submitComplaint = useCallback(
    async (suKienGocId: string, lyDoKhieuNai: string) => {
      if (isBypassMode) {
        const event = events.find((item) => item.id === suKienGocId) ?? null;
        setComplaints((prev) => [
          {
            id: `demo-${Date.now()}`,
            suKienGocId,
            lyDoKhieuNai,
            anhDinhKem: null,
            trangThai: 'PENDING',
            ketQua: null,
            thoiGianGui: new Date().toISOString(),
            thoiGianXuLy: null,
            suKienGoc: event,
          },
          ...prev,
        ]);
        return;
      }
      const created = await reputationService.createComplaint({ suKienGocId, lyDoKhieuNai });
      setComplaints((prev) => [created, ...prev]);
    },
    [isBypassMode, events]
  );

  // Tra nhanh khiếu nại theo sự kiện để hiện trạng thái ngay trên dòng nhật ký
  const complaintByEventId = useMemo(
    () => new Map(complaints.map((complaint) => [complaint.suKienGocId, complaint])),
    [complaints]
  );

  return {
    summary,
    events,
    complaints,
    complaintByEventId,
    hasMore: events.length < total,
    isLoading,
    isLoadingMore,
    reload: load,
    loadMore,
    submitComplaint,
  };
}
