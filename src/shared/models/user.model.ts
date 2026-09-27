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

// Kết quả nhận diện biển số từ ảnh - khớp BE PlateRecognitionResponseDto
// (POST /vehicle-checkin/vehicles/recognize-plate). Chưa lưu gì, chỉ để hiển thị xác nhận.
export interface PlateRecognitionResult {
  plate: string;
  confidence: number;
  annotatedImage: string | null;
  attemptsUsed: number;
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

export type ParkingSessionStatus =
  | 'checked_in'
  | 'checked_out'
  | 'awaiting_payment';

export type CheckoutPaymentMethod =
  | 'ACTIVE_PACKAGE'
  | 'WALLET_DEDUCTED'
  | 'WALLET_DEBT'
  | 'SEPAY_PENDING';

export interface ParkingSessionResponse {
  id: string | number;
  userId: number | null;
  vehicleId: number;
  packageId?: string | null;
  entryTime: string;
  exitTime: string | null;
  entryPlate: string;
  exitPlate: string | null;
  entryImage: string | null;
  exitImage: string | null;
  status: ParkingSessionStatus;
  feeToBePaid: number | null;
  feeCharged?: string | null;
  checkoutPaymentMethod?: CheckoutPaymentMethod | null;
  paymentTransactionId?: number | null;
  durationMinutes?: number | null;
  /** Chỉ có ở phiên hiện tại: phí nếu lấy xe ngay bây giờ (0 khi có gói tháng). */
  estimatedFee?: number;
  coveredByPackage?: boolean;
}

/** Gói tháng đang dùng - GET /payment/packages/me (null khi không còn gói nào). */
export interface ActivePackage {
  packageId: number;
  name: string;
  purchasedAt: string;
  expiresAt: string;
  daysLeft: number;
  activeCount: number;
  /** Hết hạn thì BE tự trừ ví mua lại gói này. */
  autoRenew: boolean;
  /** BE cho gia hạn (còn <= 2 ngày) - chỉ lúc này mới hiện nút "Gia hạn". */
  renewable: boolean;
}

export type PaymentTransactionType =
  | 'TOPUP'
  | 'PARKING_FEE'
  | 'PACKAGE_PURCHASE'
  | 'REFUND';

export type PaymentTransactionStatus = 'PENDING' | 'SUCCESS' | 'FAILED';

export interface PaymentTransaction {
  id: number;
  walletId: number;
  amount: string;
  type: PaymentTransactionType;
  status: PaymentTransactionStatus;
  referenceCode: string | null;
  userId?: number | null;
  method?: string | null;
  createdAt: string;
}

// ------------------------------------------------------------
// Dữ liệu hiển thị ở trang chủ (phần chưa có API thì dùng số liệu mẫu)
// ------------------------------------------------------------

export interface ParkingSessionSummary {
  /** Khoá của hiệu ứng mở thẻ - đổi phiên là chạy lại hiệu ứng. */
  id: string;
  plate: string;
  /** ISO - để trang chủ tự tính lại thời lượng mỗi nhịp mà không cần gọi API. */
  entryTime: string;
  checkInTime: string;
  durationMinutes: number;
  estimatedFee: number;
  /** Đang có gói tháng nên lượt này miễn phí. */
  coveredByPackage: boolean;
  /** Cổng/ô đỗ: BE chưa ghi nhận vị trí trong phiên nên hiện chỉ có ở dữ liệu mẫu. */
  slot?: string;
  zone?: string;
  gate?: string;
}

/** Khối "Cần chú ý" - mỗi dòng null thì ẩn dòng đó, cả khối trống thì ẩn luôn khối. */
export interface HomeAttention {
  violation: { titleKey: string; time: string; points: number } | null;
  /** Số ngày còn lại khi gói đã tới lúc gia hạn; null = không cần nhắc. */
  packageDaysLeft: number | null;
  packageAutoRenew: boolean;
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
  paymentMethod?: CheckoutPaymentMethod | null;
  paymentTransactionId?: number | null;
  paymentStatus?: PaymentTransactionStatus | null;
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
