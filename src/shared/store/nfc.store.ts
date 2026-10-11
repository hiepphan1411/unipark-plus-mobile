import { create } from 'zustand';
import { phoneCardService } from '../services/phone-card.service';
import type { PhoneCardAvailability } from '../services/phone-card.service';

interface NfcState {
  /** unknown: chưa kiểm tra xong - coi như chưa có để lối vào không nháy lên rồi biến mất. */
  availability: PhoneCardAvailability | 'unknown';
  refresh: () => Promise<PhoneCardAvailability>;
}

export const useNfcStore = create<NfcState>((set) => ({
  availability: 'unknown',
  refresh: async () => {
    const availability = phoneCardService.getAvailability();
    set({ availability });
    return availability;
  },
}));

/**
 * Có hiện lối vào "chạm điện thoại tại cổng" không. Chỉ Android có NFC giả lập thẻ được; máy
 * không hỗ trợ (iPhone, máy không NFC) thì ẩn hẳn - vẫn quẹt thẻ RFID ở cổng. NFC đang tắt vẫn
 * hiện để màn chạm nhắc bật.
 */
export function useHasNfc(): boolean {
  return useNfcStore((s) => s.availability === 'ready' || s.availability === 'disabled');
}
