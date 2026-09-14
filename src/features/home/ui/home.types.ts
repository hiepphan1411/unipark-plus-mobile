// ============================================================
// Các hành động trang chủ, khai báo chung để bản HIG và bản Liquid Glass
// nhận cùng một bộ callback - đổi phong cách không đổi hành vi.
// ============================================================

export interface HomeActions {
  onOpenWallet: () => void;
  onTopUp: () => void;
  onBuyPackage: () => void;
  onOpenSession: () => void;
  onOpenZones: () => void;
  /** Mở màn chạm NFC tại cổng (thay cho mã QR trước đây). */
  onOpenNfc: () => void;
  onOpenRfid: () => void;
  onFindCar: () => void;
  onOpenReputation: () => void;
  onOpenVehicles: () => void;
  onOpenProfile: () => void;
  onOpenSettings: () => void;
  onOpenNotifications: () => void;
}

/** Phần dữ liệu chung mà cả hai bản trang chủ đều nhận. */
export interface HomeViewProps {
  actions: HomeActions;
  isRefreshing: boolean;
  onRefresh: () => void;
  userName: string;
  roleLabel: string;
  /** Số thông báo chưa đọc, hiện trên nút chuông. */
  unreadCount: number;
}
