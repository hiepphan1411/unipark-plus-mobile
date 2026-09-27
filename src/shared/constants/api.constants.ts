import Constants from 'expo-constants';
import { Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';

export const CUSTOM_API_URL_STORAGE_KEY = '@unipark_custom_backend_url';

const BACKEND_PORT = '3000';

function normalizeBaseUrl(url: string): string {
  return url.trim().replace(/\/+$/, '');
}

function getEnvBackendUrl(): string | null {
  const configuredUrl = process.env.EXPO_PUBLIC_API_URL?.trim();
  return configuredUrl ? normalizeBaseUrl(configuredUrl) : null;
}

function extractHostFromExpoHostUri(hostUri: string): string | null {
  const withoutProtocol = hostUri.trim().replace(/^(exp|http|https):\/\//, '');
  const host = withoutProtocol.split('/')[0]?.split(':')[0]?.trim();
  return host || null;
}

function getExpoDevBackendUrl(): string | null {
  const hostUri = Constants.expoConfig?.hostUri;
  if (!hostUri) {
    return null;
  }

  const host = extractHostFromExpoHostUri(hostUri);
  if (!host) {
    return null;
  }

  // On native devices, localhost points back to the phone/emulator, not the dev PC.
  if (Platform.OS !== 'web' && (host === 'localhost' || host === '127.0.0.1')) {
    return null;
  }

  return `http://${host}:${BACKEND_PORT}`;
}

function getLanFallbackBackendUrl(): string | null {
  const lanIp = process.env.EXPO_PUBLIC_DEFAULT_LAN_IP?.trim();
  if (!lanIp) {
    return null;
  }

  if (lanIp.startsWith('http://') || lanIp.startsWith('https://')) {
    return normalizeBaseUrl(lanIp);
  }

  return `http://${lanIp}:${BACKEND_PORT}`;
}

export function getDefaultBackendUrl(): string {
  const envUrl = getEnvBackendUrl();
  if (envUrl) {
    return envUrl;
  }

  const expoDevUrl = getExpoDevBackendUrl();
  if (expoDevUrl) {
    return expoDevUrl;
  }

  const lanFallbackUrl = getLanFallbackBackendUrl();
  if (lanFallbackUrl) {
    return lanFallbackUrl;
  }

  if (Platform.OS === 'web' && typeof window !== 'undefined' && window.location) {
    const hostname = window.location.hostname || 'localhost';
    return `http://${hostname}:${BACKEND_PORT}`;
  }

  if (Platform.OS === 'android') {
    // Android emulator uses 10.0.2.2 to reach the host machine.
    return `http://10.0.2.2:${BACKEND_PORT}`;
  }

  return `http://localhost:${BACKEND_PORT}`;
}

let activeBaseUrl = getDefaultBackendUrl();

export function getActiveBaseUrl(): string {
  return activeBaseUrl;
}

export function setActiveBaseUrl(newUrl: string): void {
  activeBaseUrl = normalizeBaseUrl(newUrl);
  AsyncStorage.setItem(CUSTOM_API_URL_STORAGE_KEY, activeBaseUrl).catch(() => {});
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
  MY_SESSION_HISTORY: '/vehicle-checkin/sessions/my-history',

  WALLET: '/payment/wallet',
  PACKAGES: '/payment/packages',
  MY_ACTIVE_PACKAGE: '/payment/packages/me',
  MY_PACKAGE_AUTO_RENEW: '/payment/packages/me/auto-renew',
  TOPUP: '/payment/topup',
  TRANSACTIONS: '/payment/transactions',
  PAY_PARKING_FEE: '/payment/parking-fees',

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
