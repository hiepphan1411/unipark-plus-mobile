import { http } from './http.service';
import { API_ENDPOINTS } from '../constants/api.constants';
import { getDeviceInfo } from '../utils/device.util';
import type {
  AccountSummary,
  AuthSession,
  CompletePasswordResetRequest,
  CompleteRegistrationRequest,
  LoginResult,
  OtpSentResult,
  StartRegistrationRequest,
  User,
} from '../models/user.model';

// ============================================================
// Gọi các endpoint xác thực của unipark-plus-core.
// Mọi endpoint cần định danh thiết bị đều tự lấy fingerprint ở đây,
// màn hình không phải bận tâm.
// ============================================================

export const authService = {
  async login(email: string, password: string): Promise<LoginResult> {
    const device = await getDeviceInfo();
    const res = await http.post<LoginResult>(API_ENDPOINTS.LOGIN, {
      email: email.trim(),
      password,
      ...device,
    });
    return res.data;
  },

  /** Hoàn tất đăng nhập khi Backend yêu cầu OTP vì đây là thiết bị mới. */
  async verifyDeviceOtp(loginSessionId: string, otp: string): Promise<AuthSession> {
    const res = await http.post<AuthSession>(
      API_ENDPOINTS.LOGIN_VERIFY_DEVICE_OTP,
      { loginSessionId, otp }
    );
    return res.data;
  },

  async getMe(): Promise<User> {
    const res = await http.get<User>(API_ENDPOINTS.ME);
    return res.data;
  },

  async logout(): Promise<void> {
    await http.post(API_ENDPOINTS.LOGOUT).catch(() => {});
  },

  async changePassword(currentPassword: string, newPassword: string): Promise<void> {
    await http.post(API_ENDPOINTS.CHANGE_PASSWORD, {
      currentPassword,
      newPassword,
    });
  },

  async listTrustedDevices(): Promise<import('../models/user.model').TrustedDevice[]> {
    const res = await http.get<import('../models/user.model').TrustedDevice[]>(API_ENDPOINTS.TRUSTED_DEVICES);
    return res.data;
  },

  async revokeTrustedDevice(deviceId: number): Promise<void> {
    await http.delete(`${API_ENDPOINTS.TRUSTED_DEVICES}/${deviceId}`);
  },

  // ----------------------------------------------------------
  // Quên mật khẩu
  // ----------------------------------------------------------

  async lookupAccounts(email: string): Promise<AccountSummary[]> {
    const res = await http.post<{ accounts: AccountSummary[] }>(
      API_ENDPOINTS.ACCOUNT_LOOKUP,
      { email: email.trim() }
    );
    return res.data.accounts ?? [];
  },

  async sendPasswordResetOtp(accountRef: string): Promise<OtpSentResult> {
    const res = await http.post<OtpSentResult>(
      API_ENDPOINTS.PASSWORD_RESET_SEND_OTP,
      { accountRef }
    );
    return res.data;
  },

  async completePasswordReset(
    payload: Omit<CompletePasswordResetRequest, 'deviceFingerprint' | 'deviceName'>
  ): Promise<AuthSession> {
    const device = await getDeviceInfo();
    const res = await http.post<AuthSession>(
      API_ENDPOINTS.PASSWORD_RESET_COMPLETE,
      { ...payload, ...device }
    );
    return res.data;
  },

  // ----------------------------------------------------------
  // Đăng ký nhiều bước
  // ----------------------------------------------------------

  async startRegistration(
    payload: StartRegistrationRequest
  ): Promise<OtpSentResult> {
    const res = await http.post<OtpSentResult>(API_ENDPOINTS.REGISTRATION_START, {
      ...payload,
      email: payload.email.trim(),
      fullName: payload.fullName.trim(),
    });
    return res.data;
  },

  async verifyRegistrationOtp(email: string, otp: string): Promise<string> {
    const res = await http.post<{ registrationToken: string }>(
      API_ENDPOINTS.REGISTRATION_VERIFY_OTP,
      { email: email.trim(), otp }
    );
    return res.data.registrationToken;
  },

  async completeRegistration(
    payload: Omit<CompleteRegistrationRequest, 'deviceFingerprint' | 'deviceName'>
  ): Promise<AuthSession> {
    const device = await getDeviceInfo();
    const res = await http.post<AuthSession>(
      API_ENDPOINTS.REGISTRATION_COMPLETE,
      { ...payload, ...device }
    );
    return res.data;
  },

  async resendVerificationOtp(email: string): Promise<void> {
    await http.post(API_ENDPOINTS.RESEND_VERIFICATION_OTP, {
      email: email.trim(),
    });
  },
};
