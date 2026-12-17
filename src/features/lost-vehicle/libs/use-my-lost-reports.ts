import { useCallback, useEffect, useState } from 'react';
import { useFocusEffect } from '@react-navigation/native';
import { lostVehicleService } from '../../../shared/services/lost-vehicle.service';
import { vehicleService } from '../../../shared/services/parking.service';
import { useAuthStore } from '../../../shared/store/auth.store';
import { useRealtimeStore } from '../../../shared/store/realtime.store';
import type { LostVehicleReport, Vehicle } from '../../../shared/models/user.model';

const OPEN_STATUSES: LostVehicleReport['status'][] = ['OPEN', 'INVESTIGATING'];

export function isOpenReport(report: LostVehicleReport): boolean {
  return OPEN_STATUSES.includes(report.status);
}

/**
 * Các vụ báo mất xe của tôi + xe của tôi để chọn khi báo. Bãi xe cập nhật (nhận xử lý, kết luận)
 * thì thông báo realtime tăng lostReportsVersion và danh sách tự tải lại.
 */
export function useMyLostReports() {
  const isBypassMode = useAuthStore((s) => s.isBypassMode);
  const version = useRealtimeStore((s) => s.lostReportsVersion);
  const [reports, setReports] = useState<LostVehicleReport[]>([]);
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [isLoading, setIsLoading] = useState(!isBypassMode);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [loadFailed, setLoadFailed] = useState(false);

  const load = useCallback(async () => {
    if (isBypassMode) {
      return;
    }
    try {
      const [mine, myVehicles] = await Promise.all([
        lostVehicleService.listMine(),
        vehicleService.listMyVehicles(),
      ]);
      setReports(mine);
      setVehicles(myVehicles);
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

  useEffect(() => {
    if (version > 0) void load();
  }, [version, load]);

  const refresh = useCallback(async () => {
    setIsRefreshing(true);
    try {
      await load();
    } finally {
      setIsRefreshing(false);
    }
  }, [load]);

  const report = useCallback(
    async (vehicleId: number, description: string, contactPhone: string) => {
      const created = await lostVehicleService.report({ vehicleId, description, contactPhone });
      setReports((current) => [created, ...current.filter((r) => r.id !== created.id)]);
      return created;
    },
    []
  );

  const cancel = useCallback(async (id: string) => {
    const updated = await lostVehicleService.cancel(id);
    setReports((current) => current.map((r) => (r.id === updated.id ? updated : r)));
  }, []);

  return { reports, vehicles, isLoading, isRefreshing, loadFailed, refresh, report, cancel, isBypassMode };
}
