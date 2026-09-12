import { BlurView as ExpoBlurView } from 'expo-blur';
import { cssInterop } from 'nativewind';

// ============================================================
// NativeWind v4 chỉ tự hiểu `className` trên component lõi của React Native.
// Component của thư viện ngoài phải đăng ký thủ công, nếu không className bị
// bỏ qua im lặng (lớp kính mất padding/nền mà không báo lỗi gì).
//
// Mọi nơi cần BlurView phải import từ file này, không import thẳng expo-blur.
// ============================================================

cssInterop(ExpoBlurView, { className: 'style' });

export const BlurView = ExpoBlurView;
