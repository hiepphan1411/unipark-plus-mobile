import { createNavigationContainerRef } from '@react-navigation/native';
import type { RootStackParamList } from './navigation.types';

// Điều hướng từ ngoài cây màn hình (vd chạm thông báo đẩy) - gắn vào NavigationContainer ở App.tsx
export const navigationRef = createNavigationContainerRef<RootStackParamList>();
