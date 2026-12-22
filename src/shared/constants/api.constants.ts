import AsyncStorage from '@react-native-async-storage/async-storage';

export const CUSTOM_API_URL_STORAGE_KEY = '@unipark_custom_backend_url';

/**
 * Backend triển khai chung. Mọi bản cài (Expo Go, APK, IPA) mặc định trỏ vào đây nên người dùng
 * không phải tự nhập địa chỉ; muốn trỏ về Backend chạy trên máy khác thì đổi trong Cài đặt.
 */
export const DEFAULT_BACKEND_URL = 'http://unipark-plus.duckdns.org';

function normalizeBaseUrl(url: string): string {
  return url.trim().replace(/\/+$/, '');
}

export function getDefaultBackendUrl(): string {
  // EXPO_PUBLIC_API_URL chỉ để dev tạm trỏ về máy mình; bỏ trống thì dùng máy chủ chung.
  const configuredUrl = process.env.EXPO_PUBLIC_API_URL?.trim();
  return configuredUrl ? normalizeBaseUrl(configuredUrl) : DEFAULT_BACKEND_URL;
}

let activeBaseUrl = getDefaultBackendUrl();

export function getActiveBaseUrl(): string {
  return activeBaseUrl;
}

export function setActiveBaseUrl(newUrl: string): void {
  activeBaseUrl = normalizeBaseUrl(newUrl);
  AsyncStorage.setItem(CUSTOM_API_URL_STORAGE_KEY, activeBaseUrl).catch(() => {});
}

/** Bỏ địa chỉ tự nhập, quay về máy chủ mặc định. */
export function resetActiveBaseUrl(): void {
  activeBaseUrl = getDefaultBackendUrl();
  AsyncStorage.removeItem(CUSTOM_API_URL_STORAGE_KEY).catch(() => {});
}

AsyncStorage.getItem(CUSTOM_API_URL_STORAGE_KEY)
  .then((savedUrl) => {
    if (savedUrl) {
      activeBaseUrl = normalizeBaseUrl(savedUrl);
    }
  })
  .catch(() => {});

export const API_ENDPOINTS = {
  LOGIN: '/auth/login',
  LOGIN_VERIFY_DEVICE_OTP: '/auth/login/verify-device-otp',
  REFRESH_TOKEN: '/auth/refresh',
  LOGOUT: '/auth/logout',
  ME: '/auth/me',
  CHANGE_PASSWORD: '/auth/change-password',
  TRUSTED_DEVICES: '/auth/trusted-devices',

  ACCOUNT_LOOKUP: '/auth/account-lookup',
  PASSWORD_RESET_SEND_OTP: '/auth/password-reset/send-otp',
  PASSWORD_RESET_COMPLETE: '/auth/password-reset/complete',

  REGISTRATION_START: '/auth/registration/start',
  REGISTRATION_VERIFY_OTP: '/auth/registration/verify-otp',
  REGISTRATION_COMPLETE: '/auth/registration/complete',
  RESEND_VERIFICATION_OTP: '/auth/resend-verification-otp',

  MY_VEHICLES: '/vehicle-checkin/vehicles',
  RECOGNIZE_PLATE: '/vehicle-checkin/vehicles/recognize-plate',
  CURRENT_SESSION: '/vehicle-checkin/sessions/current',
  PARKING_SLOTS: '/vehicle-checkin/slots',
  MY_SESSION_HISTORY: '/vehicle-checkin/sessions/my-history',
  PHONE_TAP_ARM: '/vehicle-checkin/phone-tap/arm',
  PHONE_TAP: '/vehicle-checkin/phone-tap',

  WALLET: '/payment/wallet',
  PACKAGES: '/payment/packages',
  MY_ACTIVE_PACKAGE: '/payment/packages/me',
  MY_PACKAGE_AUTO_RENEW: '/payment/packages/me/auto-renew',
  TOPUP: '/payment/topup',
  TRANSACTIONS: '/payment/transactions',
  PRICING_RULES: '/config/pricing-rules',
  PAY_PARKING_FEE: '/payment/parking-fees',
  MY_REFUND_REQUESTS: '/payment/refund-requests/mine',

  REPUTATION: '/reputation',
  // Giám sát trật tự đậu xe: cảnh báo đậu sai vị trí của tôi
  MY_PARKING_VIOLATIONS: '/parking-monitor/me/violations',

  MY_RFID_CARDS: '/rfid-cards/me',
  LOST_VEHICLE_REPORTS: '/lost-vehicle-reports',
} as const;

export const SCREEN_NAMES = {
  LOGIN: 'Login',
  REGISTER: 'Register',
  FORGOT_PASSWORD: 'ForgotPassword',
  MAIN_TABS: 'MainTabs',
  HOME: 'Home',
  PARKING_HISTORY: 'ParkingHistory',
  WALLET: 'Wallet',
  REPUTATION: 'Reputation',
  VEHICLES: 'Vehicles',
  SETTINGS: 'Settings',
  QR_CODE: 'QrCode',
} as const;

export type ScreenName = (typeof SCREEN_NAMES)[keyof typeof SCREEN_NAMES];
