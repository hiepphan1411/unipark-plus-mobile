import React from 'react';
import { ActivityIndicator, View } from 'react-native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { useTheme } from '../config/theme';
import { useAuthStore } from '../../shared/store/auth.store';
import { AppTabBar } from '../../shared/ui';
import type { MainTabParamList, RootStackParamList } from './navigation.types';

import { LoginScreen } from '../../features/auth/ui/LoginScreen';
import { RegisterScreen } from '../../features/auth/ui/RegisterScreen';
import { ForgotPasswordScreen } from '../../features/auth/ui/ForgotPasswordScreen';
import { HomeScreen } from '../../features/home/ui/HomeScreen';
import { ParkingHistoryScreen } from '../../features/parking-history/ui/ParkingHistoryScreen';
import { WalletScreen } from '../../features/wallet/ui/WalletScreen';
import { ReputationScreen } from '../../features/reputation/ui/ReputationScreen';
import { VehiclesScreen } from '../../features/vehicles/ui/VehiclesScreen';
import { SettingsScreen } from '../../features/settings/ui/SettingsScreen';
import { QrCodeScreen } from '../../features/qr/ui/QrCodeScreen';

// ============================================================
// Điều hướng gốc: chưa đăng nhập thì ở nhánh xác thực, đã đăng nhập thì
// vào bộ tab chính. Thanh tab là AppTabBar tự vẽ (có nút quét mã ở giữa)
// nên đổi phong cách giao diện là thanh tab đổi theo.
// ============================================================

const Stack = createNativeStackNavigator<RootStackParamList>();
const Tab = createBottomTabNavigator<MainTabParamList>();

function MainTabNavigator() {
  // Người vừa đăng ký và chọn quan tâm gói tháng thì mở thẳng tab Ví & Gói.
  const onboardingTarget = useAuthStore((s) => s.onboardingTarget);

  return (
    <Tab.Navigator
      initialRouteName={onboardingTarget ?? 'Home'}
      screenOptions={{ headerShown: false }}
      tabBar={(props) => (
        <AppTabBar
          {...props}
          onScan={() => props.navigation.navigate('QrCode' as never)}
        />
      )}
    >
      <Tab.Screen name="Home" component={HomeScreen} />
      <Tab.Screen name="ParkingHistory" component={ParkingHistoryScreen} />
      <Tab.Screen name="Wallet" component={WalletScreen} />
      <Tab.Screen name="Reputation" component={ReputationScreen} />
    </Tab.Navigator>
  );
}

export function RootNavigator() {
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const isInitializing = useAuthStore((s) => s.isInitializing);
  const { palette } = useTheme();

  if (isInitializing) {
    return (
      <View className="flex-1 items-center justify-center bg-ios-bg">
        <ActivityIndicator size="large" color={palette.primary} />
      </View>
    );
  }

  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      {!isAuthenticated ? (
        <>
          <Stack.Screen name="Login" component={LoginScreen} />
          <Stack.Screen name="Register" component={RegisterScreen} />
          <Stack.Screen name="ForgotPassword" component={ForgotPasswordScreen} />
        </>
      ) : (
        <>
          <Stack.Screen name="MainTabs" component={MainTabNavigator} />
          <Stack.Screen name="Settings" component={SettingsScreen} />
          <Stack.Screen name="Vehicles" component={VehiclesScreen} />
          <Stack.Screen
            name="QrCode"
            component={QrCodeScreen}
            options={{ presentation: 'modal' }}
          />
        </>
      )}
    </Stack.Navigator>
  );
}
