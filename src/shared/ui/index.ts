// ============================================================
// Điểm xuất duy nhất của bộ giao diện dùng chung.
// Màn hình chỉ import từ '@shared/ui', không import trực tiếp từng file.
// ============================================================

export { BlurView } from './blur';
export { Text } from './Text';
export * from './icons';
export {
  Animated,
  Appear,
  IOS_EASING,
  IOS_SPRING,
  IOS_SPRING_TIGHT,
  PressableScale,
  TIMING_BASE,
  TIMING_FAST,
  useCollapsibleHeader,
} from './motion';
export type { CollapsibleHeaderMotion, PressableScaleProps } from './motion';
export { Button, TextButton, buttonForegroundColor, buttonVariantClasses } from './Button';
export type { ButtonProps, ButtonSize, ButtonVariant } from './Button';
export { TextField, FieldGroup, ChipGroup } from './TextField';
export type { TextFieldProps } from './TextField';
export { OtpInput, OTP_LENGTH } from './OtpInput';
export {
  Group,
  GroupTitle,
  SectionTitle,
  Separator,
  ListRow,
  Metric,
  VerticalDivider,
  ZoneBar,
} from './ListGroup';
export type { ListRowProps } from './ListGroup';
export { ProgressBar, ProgressRing, Segmented, StatTile } from './Cards';
export { GlassButton, GlassCard, GlassShortcut, GlassSurface } from './Glass';
export { Badge, StatusPill } from './Badge';
export { PlateTag } from './Plate';
export type { BadgeTone } from './Badge';
export { Avatar, UserAvatar, initialsOf } from './Avatar';
export { ImageViewer } from './ImageViewer';
export { FeatureCard, useFeatureCardTheme } from './FeatureCard';
export type { FeatureCardTheme } from './FeatureCard';
export { Sheet } from './Sheet';
export { StepSlider } from './StepSlider';
export { Portal, PortalHost, useHardwareBack } from './Portal';
export { DialogHost, showAlert, showDialog } from './Dialog';
export type { DialogAction, DialogActionStyle, DialogOptions, DialogTone } from './Dialog';
export {
  KeyboardAwareScrollView,
  useKeyboardAwareField,
  useKeyboardMetrics,
} from './keyboard';
export type { KeyboardAwareScrollViewProps, KeyboardMetrics } from './keyboard';
export { OptionCard, OfferCard } from './OptionCard';
export { AuthScaffold, StepProgress, AuthFooterNote } from './AuthScaffold';
export type { AuthScaffoldProps } from './AuthScaffold';
export {
  CollapsibleHeader,
  CollapsibleScreen,
  EmptyState,
  HeaderIconButton,
  NavigationHeader,
  ScreenContainer,
  useHeaderPadding,
} from './Screen';
export { useMutedIconColor } from './tint';
export { LogoMark, LogoWordmark } from './Logo';
export { AppTabBar, useTabBarClearance } from './TabBar';
export { LoadingOverlay } from './LoadingOverlay';
export { Skeleton, SkeletonRow, SkeletonText } from './Skeleton';
export type { SkeletonProps } from './Skeleton';

