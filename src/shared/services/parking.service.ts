import { http } from './http.service';
import { API_ENDPOINTS } from '../constants/api.constants';
import type {
  RegisterVehicleRequest,
  ServicePackage,
  TopupResult,
  Vehicle,
  Wallet,
} from '../models/user.model';

// ============================================================
// Phương tiện, ví điện tử và gói dịch vụ.
// ============================================================

export const vehicleService = {
  async listMyVehicles(): Promise<Vehicle[]> {
    const res = await http.get<Vehicle[]>(API_ENDPOINTS.MY_VEHICLES);
    return res.data;
  },

  async registerVehicle(payload: RegisterVehicleRequest): Promise<Vehicle> {
    const res = await http.post<Vehicle>(API_ENDPOINTS.MY_VEHICLES, {
      ...payload,
      plate: payload.plate.trim().toUpperCase(),
    });
    return res.data;
  },

  async setDefaultVehicle(vehicleId: number): Promise<Vehicle> {
    const res = await http.patch<Vehicle>(
      `${API_ENDPOINTS.MY_VEHICLES}/${vehicleId}/default`
    );
    return res.data;
  },

  async removeVehicle(vehicleId: number): Promise<void> {
    await http.delete(`${API_ENDPOINTS.MY_VEHICLES}/${vehicleId}`);
  },

  async getCurrentSession(): Promise<any | null> {
    const res = await http.get(API_ENDPOINTS.SESSION_CURRENT);
    return res.data;
  },

  async getSessionHistory(page: number = 1, limit: number = 10): Promise<any> {
    const res = await http.get(API_ENDPOINTS.SESSION_HISTORY, {
      params: { page, limit },
    });
    return res.data;
  },
};

/** Giới hạn nạp tiền của Backend (payment.constants.ts). */
export const MIN_TOPUP_AMOUNT = 10_000;
export const TOPUP_QUICK_AMOUNTS = [20_000, 50_000, 100_000, 200_000];

export const paymentService = {
  async getWallet(): Promise<Wallet> {
    const res = await http.get<Wallet>(API_ENDPOINTS.WALLET);
    return res.data;
  },

  async listPackages(): Promise<ServicePackage[]> {
    const res = await http.get<ServicePackage[]>(API_ENDPOINTS.PACKAGES);
    return res.data;
  },

  /** Tạo yêu cầu nạp tiền, Backend trả về mã VietQR để người dùng quét chuyển khoản. */
  async createTopup(amount: number): Promise<TopupResult> {
    const res = await http.post<TopupResult>(API_ENDPOINTS.TOPUP, { amount });
    return res.data;
  },

  async purchasePackage(packageId: number): Promise<void> {
    await http.post(`${API_ENDPOINTS.PACKAGES}/${packageId}/purchase`);
  },

  async simulateTopupWebhook(referenceCode: string): Promise<void> {
    await http.post('/payment/dev/simulate-topup', { referenceCode });
  },
};

/** '150000.00' -> 150000. Backend trả decimal dạng chuỗi để không mất độ chính xác. */
export function parseMoney(value: string | number | null | undefined): number {
  if (value === null || value === undefined) {
    return 0;
  }
  const parsed = typeof value === 'number' ? value : Number.parseFloat(value);
  return Number.isFinite(parsed) ? parsed : 0;
}
