import type { ParkingAlert } from '../../../shared/services/parking-alert.service';

// ============================================================
// Dữ liệu mẫu cho chế độ bỏ qua đăng nhập (isBypassMode) - Backend thật dùng
// /parking-monitor/me/violations. Hạn chót tính lúc gọi để đồng hồ đếm ngược chạy được.
// ============================================================
export function demoParkingAlerts(): { open: ParkingAlert[]; history: ParkingAlert[] } {
  const now = Date.now();
  const active: ParkingAlert = {
    id: 'demo-active',
    status: 'WARNED',
    reason: 'ANGLE',
    level: 2,
    zoneName: 'Dãy sát tường',
    areaName: 'Nhà xe A',
    gridRow: 0,
    gridCol: 3,
    plateText: '59B1-234.56',
    forced: false,
    detected: { dTheta: 27, signedDev: 27, lateral: 0.3, outside: 0.12, neighbor: 0.08, aisle: 0, noParking: false, pdi: 1.8, headingDeg: 117 },
    finalPdi: null,
    points: -7,
    detectedAt: new Date(now - 60_000).toISOString(),
    deadlineAt: new Date(now + 4 * 60_000).toISOString(),
    resolvedAt: null,
  };
  const resolved: ParkingAlert = {
    ...active,
    id: 'demo-resolved',
    status: 'RESOLVED_BY_USER',
    level: 1,
    points: -3,
    detected: { ...active.detected!, dTheta: 19, pdi: 1.27 },
    detectedAt: new Date(now - 3 * 86_400_000).toISOString(),
    deadlineAt: new Date(now - 3 * 86_400_000 + 300_000).toISOString(),
    resolvedAt: new Date(now - 3 * 86_400_000 + 120_000).toISOString(),
  };
  return { open: [active], history: [active, resolved] };
}
