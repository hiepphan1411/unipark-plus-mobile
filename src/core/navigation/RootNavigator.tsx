import React from 'react';
import { ActivityIndicator, View } from 'react-native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { useTheme } from '../config/theme';
import { useAuthStore } from '../../shared/store/auth.store';
import { useHasNfc } from '../../shared/store/nfc.store';
import { AppTabBar } from '../../shared/ui';
import type { MainTabParamList, RootStackParamList } from './navigation.types';

import { LoginScreen } from '../../features/auth/ui/LoginScreen';
import { RegisterScreen } from '../../features/auth/ui/RegisterScreen';
import { ForgotPasswordScreen } from '../../features/auth/ui/ForgotPasswordScreen';
import { HomeScreen } from '../../features/home/ui/HomeScreen';
import { ParkingHistoryScreen } from '../../features/parking-history/ui/ParkingHistoryScreen';
import { WalletScreen } from '../../features/wallet/ui/WalletScreen';
import { CheckoutScreen } from '../../features/wallet/ui/CheckoutScreen';
import { ReputationScreen } from '../../features/reputation/ui/ReputationScreen';
import { VehiclesScreen } from '../../features/vehicles/ui/VehiclesScreen';
import { ProfileScreen } from '../../features/profile/ui/ProfileScreen';
import { SettingsScreen } from '../../features/settings/ui/SettingsScreen';
import { HomeCustomizeScreen } from '../../features/settings/ui/HomeCustomizeScreen';
import { DisplaySizeScreen } from '../../features/settings/ui/DisplaySizeScreen';
import { NfcGateScreen } from '../../features/nfc/ui/NfcGateScreen';
import { ChangePasswordScreen } from '../../features/auth/ui/ChangePasswordScreen';
import { TrustedDevicesScreen } from '../../features/auth/ui/TrustedDevicesScreen';
import { RfidCardsScreen } from '../../features/rfid-card/ui/RfidCardsScreen';
import { ParkingAlertsScreen } from '../../features/parking-alerts/ui/ParkingAlertsScreen';

// ============================================================
// Điều hướng gốc: chưa đăng nhập thì ở nhánh xác thực, đã đăng nhập thì
// vào bộ tab chính.
//
// Bộ tab luôn khai đủ 6 màn có thể gắn lên thanh dưới; AppTabBar mới là nơi
// lọc theo lựa chọn của người dùng. Nhờ vậy đổi menu truy cập nhanh không
// bao giờ làm gãy một lời gọi navigate nào.
// ============================================================

const Stack = createNativeStackNavigator<RootStackParamList>();
const Tab = createBottomTabNavigator<MainTabParamList>();

function MainTabNavigator() {
  // Người vừa đăng ký và chọn quan tâm gói tháng thì mở thẳng tab Ví & Gói.
  const onboardingTarget = useAuthStore((s) => s.onboardingTarget);
  // Máy không có NFC thì không có nút chạm NFC trên thanh tab (không có phương án thay thế)
  const hasNfc = useHasNfc();

  return (
    <Tab.Navigator
      initialRouteName={onboardingTarget ?? 'Home'}
      screenOptions={{ headerShown: false, animation: 'shift' }}
      tabBar={(props) => (
        <AppTabBar
          {...props}
          onScan={hasNfc ? () => props.navigation.navigate('NfcGate' as never) : undefined}
        />
      )}
    >
      <Tab.Screen name="Home" component={HomeScreen} />
      <Tab.Screen name="ParkingHistory" component={ParkingHistoryScreen} />
      <Tab.Screen name="Wallet" component={WalletScreen} />
      <Tab.Screen name="Reputation" component={ReputationScreen} />
      <Tab.Screen name="Vehicles" component={VehiclesScreen} />
      <Tab.Screen name="Profile" component={ProfileScreen} />
    </Tab.Navigator>
  );
}

export function RootNavigator() {
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const isInitializing = useAuthStore((s) => s.isInitializing);
  const { ios } = useTheme();
  if (isInitializing) {
    return (
      <View className="flex-1 items-center justify-center bg-ios-bg">
        <ActivityIndicator size="large" color={ios.secondary} />
      </View>
    );
  }

  return (
    <Stack.Navigator
      screenOptions={{
        headerShown: false,
        // Đẩy/kéo ngang kiểu iOS cho mọi màn con, vuốt mép trái để quay lại.
        animation: 'slide_from_right',
        gestureEnabled: true,
        animationDuration: 320,
      }}
    >
      {!isAuthenticated ? (
        <>
          <Stack.Screen name="Login" component={LoginScreen} />
          <Stack.Screen name="Register" component={RegisterScreen} />
          <Stack.Screen name="ForgotPassword" component={ForgotPasswordScreen} />
        </>
      ) : (
        <>
          <Stack.Screen
            name="MainTabs"
            component={MainTabNavigator}
            options={{ animation: 'fade' }}
          />
          <Stack.Screen name="Settings" component={SettingsScreen} />
          <Stack.Screen name="HomeCustomize" component={HomeCustomizeScreen} />
          <Stack.Screen name="DisplaySize" component={DisplaySizeScreen} />
          <Stack.Screen name="ChangePassword" component={ChangePasswordScreen} />
          <Stack.Screen name="TrustedDevices" component={TrustedDevicesScreen} />
          <Stack.Screen name="RfidCards" component={RfidCardsScreen} />
          <Stack.Screen name="ParkingAlerts" component={ParkingAlertsScreen} />
          <Stack.Screen name="Checkout" component={CheckoutScreen} />
          <Stack.Screen
            name="NfcGate"
            component={NfcGateScreen}
            options={{ presentation: 'modal', animation: 'slide_from_bottom' }}
          />
        </>
      )}
    </Stack.Navigator>
  );
}
