import { BlurView as ExpoBlurView } from 'expo-blur';
import { cssInterop } from 'nativewind';

cssInterop(ExpoBlurView, { className: 'style' });

export const BlurView = ExpoBlurView;
