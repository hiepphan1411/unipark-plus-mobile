import { Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';

// Key lưu cấu hình IP Backend tùy chỉnh trong Storage
export const CUSTOM_API_URL_STORAGE_KEY = '@unipark_custom_backend_url';

// Dynamic Backend URL resolver tùy thuộc platform & IP mạng máy chủ
export function getDefaultBackendUrl(): string {
  // Nếu có biến môi trường EXPO_PUBLIC_API_URL chỉ định sẵn
  if (process.env.EXPO_PUBLIC_API_URL && !process.env.EXPO_PUBLIC_API_URL.includes('localhost')) {
    return process.env.EXPO_PUBLIC_API_URL;
  }

  if (Platform.OS === 'web' && typeof window !== 'undefined' && window.location) {
    const hostname = window.location.hostname || 'localhost';
    return `http://${hostname}:3000`;
  }

  if (Platform.OS === 'android') {
    // Android emulator dùng 10.0.2.2 để gọi localhost máy host
    return 'http://10.0.2.2:3000';
  }

  // iOS Simulator hoặc thiết bị thật
  return 'http://localhost:3000';
}

let activeBaseUrl = getDefaultBackendUrl();

export function getActiveBaseUrl(): string {
  return activeBaseUrl;
}

export function setActiveBaseUrl(newUrl: string): void {
  activeBaseUrl = newUrl.replace(/\/$/, '');
  AsyncStorage.setItem(CUSTOM_API_URL_STORAGE_KEY, activeBaseUrl).catch(() => {});
}

// Khôi phục URL tùy chỉnh từ Storage khi khởi động
AsyncStorage.getItem(CUSTOM_API_URL_STORAGE_KEY)
  .then((savedUrl) => {
    if (savedUrl) {
      activeBaseUrl = savedUrl.replace(/\/$/, '');
    }
  })
  .catch(() => {});

export const API_ENDPOINTS = {
  // Auth cơ bản
  LOGIN: '/auth/login',
  LOGIN_VERIFY_DEVICE_OTP: '/auth/login/verify-device-otp',
  REFRESH_TOKEN: '/auth/refresh',
  LOGOUT: '/auth/logout',
  ME: '/auth/me',
  CHANGE_PASSWORD: '/auth/change-password',
  TRUSTED_DEVICES: '/auth/trusted-devices',

  // Quên mật khẩu (tìm tài khoản -> gửi OTP -> đổi mật khẩu & đăng nhập)
  ACCOUNT_LOOKUP: '/auth/account-lookup',
  PASSWORD_RESET_SEND_OTP: '/auth/password-reset/send-otp',
  PASSWORD_RESET_COMPLETE: '/auth/password-reset/complete',

  // Đăng ký nhiều bước
  REGISTRATION_START: '/auth/registration/start',
  REGISTRATION_VERIFY_OTP: '/auth/registration/verify-otp',
  REGISTRATION_COMPLETE: '/auth/registration/complete',
  RESEND_VERIFICATION_OTP: '/auth/resend-verification-otp',

  // Phương tiện của tôi
  MY_VEHICLES: '/vehicle-checkin/vehicles',
  SESSION_CURRENT: '/vehicle-checkin/sessions/current',
  SESSION_HISTORY: '/vehicle-checkin/sessions/my-history',

  // Ví & gói dịch vụ
  WALLET: '/payment/wallet',
  PACKAGES: '/payment/packages',
  TOPUP: '/payment/topup',
  TRANSACTIONS: '/payment/transactions',

  // Uy tín
  REPUTATION: '/reputation',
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
