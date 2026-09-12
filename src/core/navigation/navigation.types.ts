import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import type { CompositeScreenProps } from '@react-navigation/native';
import type { BottomTabScreenProps } from '@react-navigation/bottom-tabs';

// ============================================================
// Khai báo tuyến điều hướng một chỗ duy nhất để màn hình được gợi ý
// kiểu cho navigation.navigate(...) thay vì dùng any.
// ============================================================

export type RootStackParamList = {
  Login: undefined;
  Register: undefined;
  ForgotPassword: undefined;
  MainTabs: undefined;
  Settings: undefined;
  Vehicles: undefined;
  QrCode: undefined;
};

export type MainTabParamList = {
  Home: undefined;
  ParkingHistory: undefined;
  Wallet: undefined;
  Reputation: undefined;
};

export type RootStackScreenProps<T extends keyof RootStackParamList> =
  NativeStackScreenProps<RootStackParamList, T>;

export type MainTabScreenProps<T extends keyof MainTabParamList> =
  CompositeScreenProps<
    BottomTabScreenProps<MainTabParamList, T>,
    NativeStackScreenProps<RootStackParamList>
  >;
