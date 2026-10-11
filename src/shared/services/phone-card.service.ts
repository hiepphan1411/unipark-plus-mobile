// ============================================================
// Bản dùng cho web: trình duyệt không giả lập thẻ NFC được nên coi như máy không hỗ trợ - mọi
// lối vào chạm điện thoại bị ẩn. Bản thật nằm ở phone-card.service.native.ts.
// ============================================================

/** unsupported: không có NFC/HCE (iPhone, máy cũ, Expo Go). disabled: có NFC nhưng đang tắt. */
export type PhoneCardAvailability = 'unsupported' | 'disabled' | 'ready';

export const phoneCardService = {
  getAvailability(): PhoneCardAvailability {
    return 'unsupported';
  },

  arm(_token: string, _ttlMs: number): void {},

  disarm(): void {},

  /** Đầu đọc vừa gọi tới thẻ giả lập; trả hàm huỷ đăng ký. */
  onTap(_listener: (accepted: boolean) => void): () => void {
    return () => undefined;
  },

  openSettings(): void {},
};
