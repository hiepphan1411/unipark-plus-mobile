import { Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';

// ============================================================
// Định danh thiết bị cho cơ chế "thiết bị tin cậy" của Backend.
// Backend yêu cầu deviceFingerprint phải CỐ ĐỊNH theo máy - sinh mới mỗi lần
// đăng nhập sẽ khiến lần nào cũng bị hỏi OTP thiết bị mới.
// ============================================================

const DEVICE_ID_STORAGE_KEY = '@unipark_device_fingerprint';

let cachedFingerprint: string | null = null;

/** UUID v4 không phụ thuộc thư viện ngoài (Math.random đủ dùng cho định danh thiết bị). */
function generateUuid(): string {
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (char) => {
    const random = (Math.random() * 16) | 0;
    const value = char === 'x' ? random : (random & 0x3) | 0x8;
    return value.toString(16);
  });
}

/** Đọc (hoặc tạo lần đầu) mã định danh thiết bị, lưu vĩnh viễn trong AsyncStorage. */
export async function getDeviceFingerprint(): Promise<string> {
  if (cachedFingerprint) {
    return cachedFingerprint;
  }

  try {
    const saved = await AsyncStorage.getItem(DEVICE_ID_STORAGE_KEY);
    if (saved) {
      cachedFingerprint = saved;
      return saved;
    }
  } catch {
    // Không đọc được storage thì vẫn tiếp tục sinh mã mới bên dưới.
  }

  const fingerprint = generateUuid();
  cachedFingerprint = fingerprint;
  AsyncStorage.setItem(DEVICE_ID_STORAGE_KEY, fingerprint).catch(() => {});
  return fingerprint;
}

/** Tên thiết bị hiển thị trong danh sách "thiết bị tin cậy" và email cảnh báo. */
export function getDeviceName(): string {
  switch (Platform.OS) {
    case 'ios':
      return 'UniPark+ trên iOS';
    case 'android':
      return 'UniPark+ trên Android';
    case 'web':
      return 'UniPark+ trên trình duyệt';
    default:
      return 'UniPark+ Mobile';
  }
}

/** Gói sẵn 2 trường thiết bị mà các endpoint xác thực đều cần. */
export async function getDeviceInfo(): Promise<{
  deviceFingerprint: string;
  deviceName: string;
}> {
  return {
    deviceFingerprint: await getDeviceFingerprint(),
    deviceName: getDeviceName(),
  };
}
