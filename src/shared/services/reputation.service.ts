import { http } from './http.service';
import { API_ENDPOINTS } from '../constants/api.constants';

export type ReputationEventType =
  | 'VIOLATION_MINOR'
  | 'VIOLATION_MODERATE'
  | 'VIOLATION_SEVERE'
  | 'FRAUD_SUSPECTED'
  | 'CHECKIN_CLEAN'
  | 'COMPLAINT_ACCEPTED'
  | 'OVERNIGHT_STAY';

export type ReputationTier = 'EXCELLENT' | 'GOOD' | 'IMPROVEMENT' | 'WARNING' | 'RESTRICTED';

export interface ReputationBenefits {
  giamPhiLuot: number;
  giamGiaGoi: number;
  hanMucNo: number;
  canBaoVeXacNhan: boolean;
}

export type ComplaintStatus = 'PENDING' | 'ACCEPTED' | 'REJECTED' | 'ESCALATED';

export interface ReputationSummary {
  diemUyTin: number;
  nhanTinhTrang: string;
  hang?: ReputationTier;
  quyenLoi?: ReputationBenefits;
  diemToiDa?: number;
  soNgayThongKe: number;
  viPham: { mucNhe: number; mucTrungBinh: number; mucNghiemTrong: number };
}

export interface ReputationEntry {
  id: string;
  loaiSuKien: ReputationEventType;
  nhanSuKien: string;
  diemAnhHuong: number;
  diemTruocKhi: number;
  diemSauKhi: number;
  anhMinhChung: string | null;
  ghiChu: string | null;
  thoiGian: string;
}

export interface ReputationComplaint {
  id: string;
  suKienGocId: string;
  lyDoKhieuNai: string;
  anhDinhKem: string | null;
  trangThai: ComplaintStatus;
  ketQua: string | null;
  thoiGianGui: string;
  thoiGianXuLy: string | null;
  suKienGoc: ReputationEntry | null;
}

export interface Paginated<T> {
  items: T[];
  total: number;
  page: number;
  limit: number;
}

export interface CreateComplaintRequest {
  suKienGocId: string;
  lyDoKhieuNai: string;
  anhDinhKem?: string;
}

// Chỉ vi phạm mới được khiếu nại - khớp luật ở BE
export const COMPLAINABLE_EVENT_TYPES: readonly ReputationEventType[] = [
  'VIOLATION_MINOR',
  'VIOLATION_MODERATE',
  'VIOLATION_SEVERE',
];

export const reputationService = {
  async getSummary(): Promise<ReputationSummary> {
    const res = await http.get<ReputationSummary>(`${API_ENDPOINTS.REPUTATION}/me`);
    return res.data;
  },

  async getHistory(page = 1, limit = 20): Promise<Paginated<ReputationEntry>> {
    const res = await http.get<Paginated<ReputationEntry>>(
      `${API_ENDPOINTS.REPUTATION}/me/history`,
      { params: { page, limit } }
    );
    return res.data;
  },

  async createComplaint(payload: CreateComplaintRequest): Promise<ReputationComplaint> {
    const res = await http.post<ReputationComplaint>(
      `${API_ENDPOINTS.REPUTATION}/complaints`,
      payload
    );
    return res.data;
  },

  async listMyComplaints(page = 1, limit = 50): Promise<Paginated<ReputationComplaint>> {
    const res = await http.get<Paginated<ReputationComplaint>>(
      `${API_ENDPOINTS.REPUTATION}/complaints/me`,
      { params: { page, limit } }
    );
    return res.data;
  },
};
