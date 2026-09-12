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
  onOpenQr: () => void;
  onOpenRfid: () => void;
  onFindCar: () => void;
  onOpenReputation: () => void;
  onOpenVehicles: () => void;
  onOpenSettings: () => void;
  onOpenNotifications: () => void;
}
