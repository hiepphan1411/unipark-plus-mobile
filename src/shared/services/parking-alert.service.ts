import { http } from './http.service';
import { API_ENDPOINTS } from '../constants/api.constants';
import type { Paginated } from './reputation.service';

// ============================================================
// Cảnh báo đậu sai vị trí - khớp DTO module parking-monitor của unipark-plus-core
// (/parking-monitor/me/violations)
// ============================================================

export type ParkingAlertStatus =
  | 'WARNED'
  | 'PENDING_REVIEW'
  | 'RESOLVED_BY_USER'
  | 'VEHICLE_LEFT'
  | 'PENALIZED'
  | 'DISMISSED'
  | 'UNIDENTIFIED';

export type ParkingAlertReason = 'ANGLE' | 'LATERAL' | 'OUTSIDE' | 'TWO_SLOTS' | 'AISLE' | 'NO_PARKING';

export interface ParkingAlertMeasurement {
  dTheta: number;
  signedDev: number;
  lateral: number;
  outside: number;
  neighbor: number;
  aisle: number;
  noParking: boolean;
  pdi: number;
  headingDeg: number;
}

export interface ParkingAlert {
  id: string;
  status: ParkingAlertStatus;
  reason: ParkingAlertReason | null;
  level: number | null;
  zoneName: string;
  areaName: string;
  gridRow: number | null;
  gridCol: number | null;
  plateText: string | null;
  forced: boolean;
  detected: ParkingAlertMeasurement | null;
  finalPdi: number | null;
  /** Điểm sẽ/đã bị trừ (số âm) */
  points: number | null;
  detectedAt: string;
  deadlineAt: string | null;
  resolvedAt: string | null;
}

export interface ParkingAlertDetail extends ParkingAlert {
  evidenceImage: string | null;
  evidenceBirdseye: string | null;
  finalImage: string | null;
}

export interface RecheckResult {
  violation: ParkingAlert;
  aligned: boolean;
  currentDTheta: number | null;
  message: string | null;
}

export const parkingAlertService = {
  async listOpen(): Promise<ParkingAlert[]> {
    const res = await http.get<ParkingAlert[]>(`${API_ENDPOINTS.MY_PARKING_VIOLATIONS}/open`);
    return res.data;
  },

  async listMine(page = 1, limit = 20): Promise<Paginated<ParkingAlert>> {
    const res = await http.get<Paginated<ParkingAlert>>(API_ENDPOINTS.MY_PARKING_VIOLATIONS, {
      params: { page, limit },
    });
    return res.data;
  },

  async detail(id: string): Promise<ParkingAlertDetail> {
    const res = await http.get<ParkingAlertDetail>(`${API_ENDPOINTS.MY_PARKING_VIOLATIONS}/${id}`);
    return res.data;
  },

  /** "Tôi đã chỉnh lại" - Backend chụp kiểm tra vài lần liền nên chờ lâu hơn request thường. */
  async recheck(id: string): Promise<RecheckResult> {
    const res = await http.post<RecheckResult>(
      `${API_ENDPOINTS.MY_PARKING_VIOLATIONS}/${id}/recheck`,
      undefined,
      { timeout: 60_000 }
    );
    return res.data;
  },
};
