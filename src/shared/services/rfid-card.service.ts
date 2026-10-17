import { http } from './http.service';
import { API_ENDPOINTS } from '../constants/api.constants';
import type { MyRfidCard, MyRfidCardOverview, MyRfidCardRequest } from '../models/user.model';

// ============================================================
// Thẻ RFID của tôi: xem thẻ, khoá/mở khoá, báo mất, đăng ký thẻ mới theo đợt.
// ============================================================

const BASE = API_ENDPOINTS.MY_RFID_CARDS;

export const rfidCardService = {
  async getOverview(): Promise<MyRfidCardOverview> {
    const res = await http.get<MyRfidCardOverview>(BASE);
    return res.data;
  },

  async lock(cardId: string): Promise<MyRfidCard> {
    const res = await http.post<MyRfidCard>(`${BASE}/cards/${cardId}/lock`);
    return res.data;
  },

  async unlock(cardId: string): Promise<MyRfidCard> {
    const res = await http.post<MyRfidCard>(`${BASE}/cards/${cardId}/unlock`);
    return res.data;
  },

  async reportLost(cardId: string, note?: string): Promise<MyRfidCard> {
    const res = await http.post<MyRfidCard>(`${BASE}/cards/${cardId}/report-lost`, {
      note: note?.trim() || undefined,
    });
    return res.data;
  },

  async register(batchId: string, note?: string): Promise<MyRfidCardRequest> {
    const res = await http.post<MyRfidCardRequest>(`${BASE}/requests`, {
      batchId,
      note: note?.trim() || undefined,
    });
    return res.data;
  },

  async cancelRequest(requestId: string): Promise<MyRfidCardRequest> {
    const res = await http.delete<MyRfidCardRequest>(`${BASE}/requests/${requestId}`);
    return res.data;
  },
};
