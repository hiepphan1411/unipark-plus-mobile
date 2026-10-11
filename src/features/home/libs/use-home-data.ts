import { useCallback, useEffect, useState } from 'react';
import { AppState } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { useAuthStore } from '../../../shared/store/auth.store';
import { useRealtimeStore } from '../../../shared/store/realtime.store';
import {
  parseMoney,
  parkingSessionService,
  paymentService,
  vehicleService,
} from '../../../shared/services/parking.service';
import {
  COMPLAINABLE_EVENT_TYPES,
  reputationService,
} from '../../../shared/services/reputation.service';
import type {
  HomeAttention,
  ParkingSessionResponse,
  ParkingSessionSummary,
  ParkingZone,
  PaymentTransaction,
  Vehicle,
} from '../../../shared/models/user.model';
import { formatClockTime } from '../../../shared/utils/format.util';
import {
  DEMO_ATTENTION,
  DEMO_METRICS,
  DEMO_SESSION,
  DEMO_WALLET_BALANCE,
  DEMO_ZONES,
} from './home.demo';

// ============================================================
// Gom dữ liệu trang chủ về một chỗ để HomeView chỉ việc hiển thị.
//
// Thẻ "xe hiện tại" là realtime: tải lại khi BE báo xe vào/ra (useRealtimeStore, do
// use-realtime-sync bơm từ WebSocket + push), khi app quay lại foreground, và tự nhích thời
// lượng mỗi TICK_MS. Phí tạm tính đổi theo giờ nên chỉ hỏi lại BE mỗi FEE_REFRESH_MS.
// ============================================================

const TICK_MS = 30_000;
const FEE_REFRESH_MS = 5 * 60_000;
/** Vi phạm cũ hơn mốc này không còn "cần chú ý" trên trang chủ. */
const VIOLATION_RECENT_DAYS = 7;

export interface HomeData {
  walletBalance: number;
  walletChangeToday: number;
  reputationPoint: number;
  tripsThisMonth: number;
  reminders: number;
  /** null = chưa có API cho người dùng, giao diện không hiện số. */
  rfidCards: number | null;
  vehicles: Vehicle[];
  session: ParkingSessionSummary | null;
  /** Rỗng khi chạy thật (chưa có API sức chứa) - giao diện ẩn cả khối. */
  zones: ParkingZone[];
  attention: HomeAttention;
  /** Lần tải đầu chưa xong - giao diện hiện khung giữ chỗ thay vì số mặc định (0đ, 0 lượt). */
  isLoading: boolean;
}

const EMPTY_ATTENTION: HomeAttention = {
  violation: null,
  packageDaysLeft: null,
  packageAutoRenew: false,
};

function toSessionSummary(session: ParkingSessionResponse): ParkingSessionSummary {
  return {
    id: String(session.id),
    plate: session.entryPlate,
    entryTime: session.entryTime,
    checkInTime: formatClockTime(session.entryTime),
    durationMinutes: minutesSince(session.entryTime),
    estimatedFee: session.estimatedFee ?? session.feeToBePaid ?? 0,
    coveredByPackage: session.coveredByPackage ?? false,
  };
}

function minutesSince(iso: string): number {
  return Math.max(0, Math.floor((Date.now() - new Date(iso).getTime()) / 60_000));
}

function isSameDay(iso: string, now: Date): boolean {
  return new Date(iso).toDateString() === now.toDateString();
}

function isSameMonth(iso: string, now: Date): boolean {
  const date = new Date(iso);
  return date.getFullYear() === now.getFullYear() && date.getMonth() === now.getMonth();
}

/** Biến động ví trong ngày: chỉ tính giao dịch đã hoàn tất, nạp/hoàn là +, còn lại là -. */
function sumWalletChangeToday(transactions: PaymentTransaction[], now: Date): number {
  return transactions
    .filter((tx) => tx.status === 'SUCCESS' && isSameDay(tx.createdAt, now))
    .reduce((sum, tx) => {
      const amount = parseMoney(tx.amount);
      return tx.type === 'TOPUP' || tx.type === 'REFUND' ? sum + amount : sum - amount;
    }, 0);
}

export function useHomeData() {
  const user = useAuthStore((s) => s.user);
  const isBypassMode = useAuthStore((s) => s.isBypassMode);
  const refreshUser = useAuthStore((s) => s.refreshUser);
  const sessionVersion = useRealtimeStore((s) => s.sessionVersion);

  // Chạy thật thì không mượn số dư mẫu: khung giữ chỗ che lúc đang tải, tải lỗi thì hiện 0
  const [walletBalance, setWalletBalance] = useState(() => (isBypassMode ? DEMO_WALLET_BALANCE : 0));
  const [walletChangeToday, setWalletChangeToday] = useState(0);
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [session, setSession] = useState<ParkingSessionSummary | null>(null);
  const [tripsThisMonth, setTripsThisMonth] = useState(0);
  const [reminders, setReminders] = useState(0);
  const [attention, setAttention] = useState<HomeAttention>(EMPTY_ATTENTION);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [isLoading, setIsLoading] = useState(!isBypassMode);
  // Chỉ để kích render lại mỗi nhịp - thời lượng tính từ entryTime lúc render
  const [, setTick] = useState(0);

  /** Riêng thẻ xe hiện tại - gọi lại khi có sự kiện realtime, không kéo cả trang. */
  const loadSession = useCallback(async () => {
    if (isBypassMode) {
      return;
    }
    try {
      const current = await parkingSessionService.getCurrentSession();
      setSession(current ? toSessionSummary(current) : null);
    } catch {
      // Lỗi mạng: giữ thẻ cũ, lần sau tải lại
    }
  }, [isBypassMode]);

  const load = useCallback(async () => {
    if (isBypassMode) {
      return;
    }

    // Mỗi nguồn hỏng thì chỉ khối đó giữ giá trị cũ, không làm trắng cả trang chủ.
    const [wallet, myVehicles, transactions, history, activePackage, reputation] =
      await Promise.all([
        paymentService.getWallet().catch(() => null),
        vehicleService.listMyVehicles().catch(() => null),
        paymentService.listTransactions(50).catch(() => null),
        parkingSessionService.listMyHistory(100).catch(() => null),
        paymentService.getActivePackage().catch(() => undefined),
        reputationService.getHistory(1, 20).catch(() => null),
        loadSession(),
      ]);

    const now = new Date();
    if (wallet) {
      setWalletBalance(parseMoney(wallet.balance));
    }
    if (myVehicles) {
      setVehicles(myVehicles);
    }
    if (transactions) {
      setWalletChangeToday(sumWalletChangeToday(transactions, now));
      // Nhắc nhở = các khoản nợ phí gửi xe chưa trả
      setReminders(
        transactions.filter((tx) => tx.type === 'PARKING_FEE' && tx.status === 'PENDING').length
      );
    }
    if (history) {
      setTripsThisMonth(history.filter((item) => isSameMonth(item.entryTime, now)).length);
    }

    const violation = reputation?.items.find(
      (entry) =>
        COMPLAINABLE_EVENT_TYPES.includes(entry.loaiSuKien) &&
        now.getTime() - new Date(entry.thoiGian).getTime() <
          VIOLATION_RECENT_DAYS * 24 * 60 * 60_000
    );
    setAttention((current) => ({
      violation: reputation
        ? violation
          ? {
              titleKey: `reputation.events.${violation.loaiSuKien}`,
              time: formatClockTime(violation.thoiGian),
              points: violation.diemAnhHuong,
            }
          : null
        : current.violation,
      // Mốc "tới lúc gia hạn" do BE quyết (renewable), không tự đặt ngưỡng riêng ở app
      packageDaysLeft:
        activePackage === undefined
          ? current.packageDaysLeft
          : activePackage?.renewable
            ? activePackage.daysLeft
            : null,
      packageAutoRenew:
        activePackage === undefined ? current.packageAutoRenew : !!activePackage?.autoRenew,
    }));
    setIsLoading(false);
  }, [isBypassMode, loadSession]);

  useFocusEffect(
    useCallback(() => {
      void load();
    }, [load])
  );

  // BE báo xe vào/ra (socket hoặc push) -> tải lại thẻ xe + ví (lượt ra có thể vừa trừ tiền)
  useEffect(() => {
    if (sessionVersion > 0) {
      void load();
    }
  }, [sessionVersion, load]);

  // Quay lại app (vd sau khi mở thông báo đẩy) -> dữ liệu có thể đã cũ
  useEffect(() => {
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') {
        void load();
      }
    });
    return () => subscription.remove();
  }, [load]);

  // Thời lượng tự nhích khi đang có xe; phí tạm tính hỏi lại BE thưa hơn
  const hasSession = !!session;
  useEffect(() => {
    if (!hasSession) {
      return;
    }
    const tick = setInterval(() => setTick((value) => value + 1), TICK_MS);
    const fee = setInterval(() => void loadSession(), FEE_REFRESH_MS);
    return () => {
      clearInterval(tick);
      clearInterval(fee);
    };
  }, [hasSession, loadSession]);

  const refresh = useCallback(async () => {
    setIsRefreshing(true);
    try {
      await Promise.all([load(), refreshUser()]);
    } finally {
      setIsRefreshing(false);
    }
  }, [load, refreshUser]);

  const liveSession = isBypassMode ? DEMO_SESSION : session;

  const data: HomeData = isBypassMode
    ? {
        walletBalance,
        walletChangeToday: DEMO_METRICS.walletChangeToday,
        reputationPoint: user?.reputationPoint ?? 0,
        tripsThisMonth: DEMO_METRICS.tripsThisMonth,
        reminders: DEMO_METRICS.reminders,
        rfidCards: DEMO_METRICS.rfidCards,
        vehicles,
        session: DEMO_SESSION,
        zones: DEMO_ZONES,
        attention: DEMO_ATTENTION,
        isLoading: false,
      }
    : {
        walletBalance,
        walletChangeToday,
        reputationPoint: user?.reputationPoint ?? 0,
        tripsThisMonth,
        reminders,
        rfidCards: null,
        vehicles,
        session: liveSession
          ? { ...liveSession, durationMinutes: minutesSince(liveSession.entryTime) }
          : null,
        zones: [],
        attention,
        isLoading,
      };

  return { data, isRefreshing, refresh };
}
