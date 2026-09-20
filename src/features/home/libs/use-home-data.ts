import { useCallback, useState } from 'react';
import { useFocusEffect } from '@react-navigation/native';
import { useAuthStore } from '../../../shared/store/auth.store';
import {
  parseMoney,
  paymentService,
  vehicleService,
} from '../../../shared/services/parking.service';
import type { Vehicle } from '../../../shared/models/user.model';
import {
  DEMO_ATTENTION,
  DEMO_METRICS,
  DEMO_SESSION,
  DEMO_WALLET_BALANCE,
  DEMO_ZONES,
} from './home.demo';

// ============================================================
// Gom dữ liệu trang chủ về một chỗ để hai phong cách hiển thị (HIG và
// Liquid Glass) dùng chung đúng một nguồn - đổi phong cách không đổi số liệu.
// ============================================================

export interface HomeData {
  walletBalance: number;
  walletChangeToday: number;
  reputationPoint: number;
  tripsThisMonth: number;
  reminders: number;
  rfidCards: number;
  vehicles: Vehicle[];
  session: typeof DEMO_SESSION | null;
  zones: typeof DEMO_ZONES;
  attention: typeof DEMO_ATTENTION;
}

export function useHomeData() {
  const user = useAuthStore((s) => s.user);
  const isBypassMode = useAuthStore((s) => s.isBypassMode);
  const refreshUser = useAuthStore((s) => s.refreshUser);

  const [walletBalance, setWalletBalance] = useState(DEMO_WALLET_BALANCE);
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [currentSession, setCurrentSession] = useState<any | null>(null);
  const [isRefreshing, setIsRefreshing] = useState(false);

  const load = useCallback(async () => {
    if (isBypassMode) {
      return;
    }

    // Mỗi nguồn hỏng thì chỉ khối đó giữ giá trị cũ, không làm trắng cả trang chủ.
    const [wallet, myVehicles, sessionData] = await Promise.all([
      paymentService.getWallet().catch(() => null),
      vehicleService.listMyVehicles().catch(() => null),
      vehicleService.getCurrentSession().catch(() => null),
    ]);

    if (wallet) {
      setWalletBalance(parseMoney(wallet.balance));
    }
    if (myVehicles) {
      setVehicles(myVehicles);
    }
    if (sessionData !== undefined) { // allow null to clear session if no active session
      setCurrentSession(sessionData);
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
      await Promise.all([load(), refreshUser()]);
    } finally {
      setIsRefreshing(false);
    }
  }, [load, refreshUser]);

  const defaultVehicle = vehicles.find((item) => item.isDefault) ?? vehicles[0];

  const data: HomeData = {
    walletBalance,
    walletChangeToday: DEMO_METRICS.walletChangeToday,
    reputationPoint: user?.reputationPoint ?? 0,
    tripsThisMonth: DEMO_METRICS.tripsThisMonth,
    reminders: DEMO_METRICS.reminders,
    rfidCards: DEMO_METRICS.rfidCards,
    vehicles,
    session: currentSession
      ? {
          plate: currentSession.entryPlate,
          slot: 'A12',
          zone: 'Khu A',
          gate: 'Cổng 1',
          checkInTime: currentSession.entryTime,
          durationMinutes: Math.floor((new Date().getTime() - new Date(currentSession.entryTime).getTime()) / 60000),
          estimatedFee: currentSession.feeToBePaid ?? 0,
        }
      : isBypassMode
        ? defaultVehicle
          ? { ...DEMO_SESSION, plate: defaultVehicle.plate }
          : DEMO_SESSION
        : null,
    zones: DEMO_ZONES,
    attention: DEMO_ATTENTION,
  };

  return { data, isRefreshing, refresh };
}
