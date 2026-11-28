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
