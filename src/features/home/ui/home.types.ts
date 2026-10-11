import type { HomeData } from '../libs/use-home-data';

// ============================================================
// Hành động và dữ liệu của trang chủ: HomeScreen dựng, HomeView chỉ hiển thị.
// ============================================================

export interface HomeActions {
  onOpenWallet: () => void;
  onTopUp: () => void;
  onBuyPackage: () => void;
  onOpenSession: () => void;
  onOpenZones: () => void;
  /** Mở màn chạm NFC tại cổng. Không có = máy không có NFC, ẩn mọi lối vào chạm NFC. */
  onOpenNfc?: () => void;
  onOpenRfid: () => void;
  onFindCar: () => void;
  onOpenReputation: () => void;
  onOpenVehicles: () => void;
  onOpenProfile: () => void;
  onOpenSettings: () => void;
  onOpenNotifications: () => void;
  /** Mở "Tuỳ chỉnh trang chủ" (ảnh nền, kiểu thẻ tổng quan). */
  onCustomize: () => void;
}

/** Dữ liệu HomeView nhận từ HomeScreen. */
export interface HomeViewProps {
  data: HomeData;
  actions: HomeActions;
  isRefreshing: boolean;
  onRefresh: () => void;
  /** Họ tên đầy đủ - hiện lớn ở lời chào đầu trang. null = hồ sơ đang tải, hiện khung giữ chỗ. */
  userName: string | null;
  /** Số thông báo chưa đọc, hiện trên nút chuông. */
  unreadCount: number;
}
