import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import type { CompositeScreenProps, NavigatorScreenParams } from '@react-navigation/native';
import type { BottomTabScreenProps } from '@react-navigation/bottom-tabs';

export type RootStackParamList = {
  Login: undefined;
  Register: undefined;
  ForgotPassword: undefined;
  MainTabs: NavigatorScreenParams<MainTabParamList> | undefined;
  Settings: undefined;
  /** Ảnh nền đầu trang chủ và kiểu thẻ tổng quan. */
  HomeCustomize: undefined;
  /** Cỡ chữ tiêu đề, chữ nội dung và độ cao thành phần. */
  DisplaySize: undefined;
  NfcGate: undefined;
  Checkout: { packageId: string };
  ChangePassword: undefined;
  TrustedDevices: undefined;
  /** Thẻ RFID của tôi: khoá, báo mất, đăng ký thẻ mới theo đợt. */
  RfidCards: undefined;
  /** Cảnh báo đậu sai vị trí (camera giám sát) - mở từ thông báo thì kèm id cảnh báo. */
  ParkingAlerts: { violationId?: string } | undefined;
  /** Báo mất xe và theo dõi xử lý - mở từ Xe của tôi (kèm xe chọn sẵn) hoặc từ thông báo. */
  LostVehicles: { vehicleId?: number } | undefined;
};

export type MainTabParamList = {
  Home: undefined;
  ParkingHistory: undefined;
  Wallet: undefined;
  Reputation: undefined;
  Vehicles: undefined;
  Profile: undefined;
};

export type RootStackScreenProps<T extends keyof RootStackParamList> =
  NativeStackScreenProps<RootStackParamList, T>;

export type MainTabScreenProps<T extends keyof MainTabParamList> =
  CompositeScreenProps<
    BottomTabScreenProps<MainTabParamList, T>,
    NativeStackScreenProps<RootStackParamList>
  >;
