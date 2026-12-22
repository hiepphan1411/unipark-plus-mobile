import { Platform } from 'react-native';
import { http } from './http.service';
import { API_ENDPOINTS } from '../constants/api.constants';
import type {
  ActivePackage,
  PackageRefundEligibility,
  PackageRefundRequest,
  ParkingSessionResponse,
  PaymentTransaction,
  PhoneTapArm,
  PhoneTapStatus,
  PlateRecognitionResult,
  PricingRule,
  RegisterVehicleRequest,
  ServicePackage,
  TopupResult,
  Vehicle,
  Wallet,
} from '../models/user.model';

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

function unwrapList<T>(payload: unknown): T[] {
  if (Array.isArray(payload)) {
    return payload as T[];
  }
  if (payload && typeof payload === 'object') {
    const record = payload as { items?: unknown; data?: unknown };
    if (Array.isArray(record.items)) {
      return record.items as T[];
    }
    if (Array.isArray(record.data)) {
      return record.data as T[];
    }
  }
  return [];
}

export interface ParkingSlots {
  totalSlots: number;
  occupiedSlots: number;
  availableSlots: number;
}

export const parkingSessionService = {
  async getCurrentSession(): Promise<ParkingSessionResponse | null> {
    try {
      const res = await http.get<ParkingSessionResponse>(
        API_ENDPOINTS.CURRENT_SESSION
      );
      return res.data;
    } catch (error) {
      const status = (error as { response?: { status?: number } }).response
        ?.status;
      if (status === 404) {
        return null;
      }
      throw error;
    }
  },

  async getSlots(): Promise<ParkingSlots> {
    const res = await http.get<ParkingSlots>(API_ENDPOINTS.PARKING_SLOTS);
    return res.data;
  },

  /** Bấm "Bắt đầu chạm": xin mã lượt chạm để thẻ giả lập đưa cho đầu đọc RFID. */
  async armPhoneTap(): Promise<PhoneTapArm> {
    const res = await http.post<PhoneTapArm>(API_ENDPOINTS.PHONE_TAP_ARM);
    return res.data;
  },

  /** Hỏi định kỳ sau khi bật quét: đầu đọc đã nhận chưa, kết quả ra sao. */
  async getPhoneTapStatus(token: string): Promise<PhoneTapStatus> {
    const res = await http.get<PhoneTapStatus>(`${API_ENDPOINTS.PHONE_TAP}/${token}`);
    return res.data;
  },

  /** Rời màn chạm / bấm Huỷ: mã còn đang chờ không dùng được nữa. Lỗi mạng thì thôi - mã tự hết hạn. */
  async cancelPhoneTap(token: string): Promise<void> {
    await http.delete(`${API_ENDPOINTS.PHONE_TAP}/${token}`).catch(() => undefined);
  },

  /** BE mặc định limit=10 - thống kê theo tháng ở trang chủ cần lấy rộng hơn. */
  async listMyHistory(limit = 50): Promise<ParkingSessionResponse[]> {
    const res = await http.get<unknown>(API_ENDPOINTS.MY_SESSION_HISTORY, {
      params: { page: 1, limit },
    });
    return unwrapList<ParkingSessionResponse>(res.data);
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

  /**
   * CHỈ DÙNG KHI DEV (nút trong Sheet nạp tiền hiện theo __DEV__): giả lập SePay báo có tiền vào.
   * BE trả 403 ở production. Kết quả vẫn về qua WebSocket /ws/wallet như chuyển khoản thật.
   */
  async simulateTopupWebhook(referenceCode: string): Promise<void> {
    await http.post('/payment/dev/simulate-topup', { referenceCode });
  },

  async getActivePackage(): Promise<ActivePackage | null> {
    const res = await http.get<ActivePackage | null>(API_ENDPOINTS.MY_ACTIVE_PACKAGE);
    return res.data ?? null;
  },

  /** Bật/tắt tự gia hạn cho các gói còn hạn - trả gói đang dùng sau khi cập nhật. */
  async setAutoRenew(autoRenew: boolean): Promise<ActivePackage> {
    const res = await http.patch<ActivePackage>(API_ENDPOINTS.MY_PACKAGE_AUTO_RENEW, {
      autoRenew,
    });
    return res.data;
  },

  async purchasePackage(packageId: number): Promise<void> {
    await http.post(`${API_ENDPOINTS.PACKAGES}/${packageId}/purchase`);
  },

  /** Mới nhất trước. BE giới hạn tối đa MAX_TRANSACTIONS_LIMIT (payment.constants.ts). */
  async listTransactions(limit = 20): Promise<PaymentTransaction[]> {
    const res = await http.get<unknown>(API_ENDPOINTS.TRANSACTIONS, {
      params: { page: 1, limit },
    });
    return unwrapList<PaymentTransaction>(res.data);
  },

  /** Giá đang áp dụng và lần đổi giá gần nhất sắp tới (nếu đã lên lịch). */
  async getParkingPricing(): Promise<{ active: PricingRule | null; next: PricingRule | null }> {
    const res = await http.get<PricingRule[]>(API_ENDPOINTS.PRICING_RULES);
    const scheduled = res.data
      .filter((rule) => rule.status === 'SCHEDULED' && rule.effectiveFrom)
      .sort((a, b) => Date.parse(a.effectiveFrom!) - Date.parse(b.effectiveFrom!));
    return {
      active: res.data.find((rule) => rule.status === 'ACTIVE') ?? null,
      next: scheduled[0] ?? null,
    };
  },

  async payParkingFeeDebt(transactionId: number): Promise<PaymentTransaction> {
    const res = await http.post<PaymentTransaction>(
      `${API_ENDPOINTS.PAY_PARKING_FEE}/${transactionId}/pay`
    );
    return res.data;
  },

  async getParkingFeeDebtQr(
    transactionId: number
  ): Promise<TopupResult & { transactionId: number }> {
    const res = await http.post<TopupResult & { transactionId: number }>(
      `${API_ENDPOINTS.PAY_PARKING_FEE}/${transactionId}/qr`
    );
    return res.data;
  },

  /** Gọi trước khi hiện nút "Yêu cầu hoàn tiền" - chỉ hiện khi eligible=true. */
  async checkPackageRefundEligibility(
    userPackageId: number
  ): Promise<PackageRefundEligibility> {
    const res = await http.get<PackageRefundEligibility>(
      `${API_ENDPOINTS.PACKAGES}/${userPackageId}/refund-eligibility`
    );
    return res.data;
  },

  /** Chỉ hoàn vào ví UniPark+ của người dùng đăng nhập, xử lý ngay. */
  async requestPackageRefund(userPackageId: number): Promise<PackageRefundRequest> {
    const res = await http.post<PackageRefundRequest>(
      `${API_ENDPOINTS.PACKAGES}/${userPackageId}/refund-request`,
      { refundMethod: 'WALLET' }
    );
    return res.data;
  },

  async listMyRefundRequests(): Promise<PackageRefundRequest[]> {
    const res = await http.get<unknown>(API_ENDPOINTS.MY_REFUND_REQUESTS);
    return unwrapList<PackageRefundRequest>(res.data);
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
