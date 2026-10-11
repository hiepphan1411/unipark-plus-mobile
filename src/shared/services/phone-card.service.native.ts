import { Platform } from 'react-native';
import { requireOptionalNativeModule } from 'expo';
import type { NativeModule } from 'expo';
import type { PhoneCardAvailability } from './phone-card.service';

export type { PhoneCardAvailability } from './phone-card.service';

// ============================================================
// Điện thoại Android làm thẻ ở đầu đọc RFID (HCE) - module native modules/unipark-hce.
//
// Thẻ giả lập chỉ trả lời đầu đọc khi đã arm(mã lượt chạm): khách mở app và bấm "Bắt đầu chạm".
// iPhone không cho app thường giả lập thẻ, Expo Go không có module native -> 'unsupported'.
// ============================================================

type UniparkHceEvents = {
  onTap: (event: { accepted: boolean }) => void;
};

declare class UniparkHceModule extends NativeModule<UniparkHceEvents> {
  getAvailability(): PhoneCardAvailability;
  arm(token: string, ttlMs: number): void;
  disarm(): void;
  openNfcSettings(): void;
}

const native =
  Platform.OS === 'android'
    ? requireOptionalNativeModule<UniparkHceModule>('UniparkHce')
    : null;

export const phoneCardService = {
  getAvailability(): PhoneCardAvailability {
    if (!native) {
      return 'unsupported';
    }
    try {
      return native.getAvailability();
    } catch {
      return 'unsupported';
    }
  },

  arm(token: string, ttlMs: number): void {
    native?.arm(token, Math.max(1000, Math.round(ttlMs)));
  },

  disarm(): void {
    native?.disarm();
  },

  /** Đầu đọc vừa gọi tới thẻ giả lập; trả hàm huỷ đăng ký. */
  onTap(listener: (accepted: boolean) => void): () => void {
    const subscription = native?.addListener('onTap', (event) => listener(event.accepted));
    return () => subscription?.remove();
  },

  openSettings(): void {
    native?.openNfcSettings();
  },
};
