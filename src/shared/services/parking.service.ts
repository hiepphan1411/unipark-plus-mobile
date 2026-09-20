import { Platform } from 'react-native';
import { http } from './http.service';
import { API_ENDPOINTS } from '../constants/api.constants';
import type {
  PlateRecognitionResult,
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

  /**
   * Gửi ảnh biển số lên Backend để AI nhận diện (đăng ký xe qua ảnh). Backend tự thử lại
   * nhiều lần nếu độ tin cậy chưa đạt nên timeout phải dài hơn mức mặc định 15s của `http`.
   * Chưa lưu gì - chỉ trả biển số gợi ý để khách hàng xem/sửa rồi xác nhận qua registerVehicle.
   */
  async recognizePlate(photo: {
    uri: string;
    name: string;
    type: string;
  }): Promise<PlateRecognitionResult> {
    const isWeb = Platform.OS === 'web';
    const formData = new FormData();

    if (isWeb) {
      // Tren web, expo-image-picker tra ve uri dang blob:/data: - FormData chuan cua
      // trinh duyet can 1 Blob that, khong hieu duoc object {uri,name,type} kieu RN.
      const blob = await (await fetch(photo.uri)).blob();
      formData.append('image', blob, photo.name);
    } else {
      formData.append(
        'image',
        { uri: photo.uri, name: photo.name, type: photo.type } as unknown as Blob
      );
    }

    const res = await http.post<PlateRecognitionResult>(API_ENDPOINTS.RECOGNIZE_PLATE, formData, {
      // Web: de trinh duyet tu sinh boundary. Native: RN can khai tuong minh multipart/form-data.
      headers: { 'Content-Type': isWeb ? undefined : 'multipart/form-data' },
      timeout: 60000,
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
};

/** '150000.00' -> 150000. Backend trả decimal dạng chuỗi để không mất độ chính xác. */
export function parseMoney(value: string | number | null | undefined): number {
  if (value === null || value === undefined) {
    return 0;
  }
  const parsed = typeof value === 'number' ? value : Number.parseFloat(value);
  return Number.isFinite(parsed) ? parsed : 0;
}
