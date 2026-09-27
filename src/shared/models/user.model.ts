// ============================================================
// Kiểu dữ liệu dùng chung, bám sát DTO của unipark-plus-core.
// ============================================================

export type UserRole = 'student' | 'lecturer' | 'security' | 'admin';
export type UserStatus = 'active' | 'locked';
export type Gender = 'male' | 'female' | 'other';

export interface User {
  id: number | string;
  email: string;
  role: UserRole;
  status?: UserStatus;
  fullName: string | null;
  phoneNumber: string | null;
  gender: Gender | null;
  /** Dạng 'YYYY-MM-DD'. */
  dateOfBirth: string | null;
  reputationPoint: number;
  emailVerified?: boolean;
  userIdNumber?: string | null;
  createdAt?: string;
}

export interface LoginRequest {
  email: string;
  password: string;
  deviceFingerprint: string;
  deviceName?: string;
}

/** Kết quả đăng nhập: hoặc vào thẳng, hoặc phải nhập OTP vì là thiết bị mới. */
export type LoginResult =
  | { status: 'SUCCESS'; user: User; accessToken: string; refreshToken: string }
  | { status: 'NEW_DEVICE_OTP_REQUIRED'; loginSessionId: string };

export interface AuthSession {
  status: 'SUCCESS';
  user: User;
  accessToken: string;
  refreshToken: string;
}

// ------------------------------------------------------------
// Quên mật khẩu
// ------------------------------------------------------------

export interface AccountSummary {
  accountRef: string;
  email: string;
  maskedEmail: string;
  fullName: string | null;
  role: string;
}

export interface TrustedDevice {
  id: number;
  deviceName: string | null;
  lastUsedAt: string;
  createdAt: string;
}

export interface OtpSentResult {
  maskedEmail: string;
  expiresInMinutes: number;
}

export interface CompletePasswordResetRequest {
  accountRef: string;
  otp: string;
  newPassword: string;
  deviceFingerprint: string;
  deviceName?: string;
}

// ------------------------------------------------------------
// Đăng ký nhiều bước
// ------------------------------------------------------------

export interface StartRegistrationRequest {
  email: string;
  fullName: string;
  gender: Gender;
  /** Dạng 'YYYY-MM-DD'. */
  dateOfBirth: string;
  phoneNumber?: string;
}

export interface CompleteRegistrationRequest {
  registrationToken: string;
  password: string;
  deviceFingerprint: string;
  deviceName?: string;
}

// ------------------------------------------------------------
// Phương tiện
// ------------------------------------------------------------

export type VehicleType =
  | 'motorbike'
  | 'electric_motorbike'
  | 'electric_bike'
  | 'car';

export interface Vehicle {
  id: number;
  plate: string;
  vehicleType: VehicleType | string | null;
  brandName: string | null;
  isDefault: boolean;
  createdAt: string;
}

export interface RegisterVehicleRequest {
  plate: string;
  vehicleType?: VehicleType;
  brandName?: string;
  isDefault?: boolean;
}

// ------------------------------------------------------------
// Ví & gói dịch vụ
// ------------------------------------------------------------

export interface Wallet {
  /** Chuỗi decimal, ví dụ '150000.00'. */
  balance: string;
  updatedAt: string;
}

/** Kết quả tạo yêu cầu nạp tiền - dữ liệu để hiển thị mã VietQR cho người dùng quét. */
export interface TopupResult {
  referenceCode: string;
  amount: number;
  bankAccountNumber: string;
  bankAccountName: string;
  bankBin: string;
  /** Ảnh PNG dạng data URL, gắn thẳng vào <Image source={{ uri }} />. */
  qrCode: string;
}

export interface ServicePackage {
  id: number;
  name: string;
  price: string;
  durationDays: number;
  /** Đối tượng được mua - BE đã lọc sẵn theo vai trò người đang đăng nhập */
  targetRole?: 'all' | 'student' | 'lecturer';
  /** Mô tả do Admin nhập ở màn Quản lý gói */
  description?: string | null;
}

// ------------------------------------------------------------
// Dữ liệu hiển thị ở trang chủ (phần chưa có API thì dùng số liệu mẫu)
// ------------------------------------------------------------

export interface ParkingSessionSummary {
  plate: string;
  slot: string;
  zone: string;
  gate: string;
  checkInTime: string;
  durationMinutes: number;
  estimatedFee: number;
}

export interface ParkingZone {
  id: string;
  name: string;
  used: number;
  total: number;
}

export interface ParkingHistoryItem {
  id: string;
  plate: string;
  checkInAt: string;
  checkOutAt: string | null;
  fee: number | null;
  isMonthlyPass: boolean;
  /** Khu và ô đỗ do cổng ghi nhận; chưa có API thì để trống. */
  zone?: string;
  slot?: string;
  gateIn?: string;
  gateOut?: string;
}

export interface ReputationEvent {
  id: string;
  title: string;
  description: string;
  changeAmount: number;
  occurredAt: string;
}
