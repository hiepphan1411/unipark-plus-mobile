import { http } from './http.service';
import { API_ENDPOINTS } from '../constants/api.constants';
import type { LostVehicleReport } from '../models/user.model';

const BASE = API_ENDPOINTS.LOST_VEHICLE_REPORTS;

export const lostVehicleService = {
  async listMine(): Promise<LostVehicleReport[]> {
    const res = await http.get<LostVehicleReport[]>(`${BASE}/me`);
    return res.data;
  },

  async report(params: { vehicleId: number; description: string; contactPhone?: string }): Promise<LostVehicleReport> {
    const res = await http.post<LostVehicleReport>(BASE, {
      vehicleId: params.vehicleId,
      description: params.description.trim(),
      contactPhone: params.contactPhone?.trim() || undefined,
    });
    return res.data;
  },

  async cancel(id: string): Promise<LostVehicleReport> {
    const res = await http.post<LostVehicleReport>(`${BASE}/me/${id}/cancel`);
    return res.data;
  },
};
