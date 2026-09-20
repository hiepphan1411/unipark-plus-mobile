// ============================================================
// Điểm xuất duy nhất của bộ giao diện dùng chung.
// Màn hình chỉ import từ '@shared/ui', không import trực tiếp từng file.
// ============================================================

export { BlurView } from './blur';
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
export { Button, TextButton, buttonForegroundColor } from './Button';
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
export {
  GlassBackground,
  GlassCard,
  GlassAlertCard,
  GlassButton,
  GlassStat,
  GlassSectionHeader,
  GlassShortcut,
} from './Glass';
export { Badge, StatusPill } from './Badge';
export type { BadgeTone } from './Badge';
export { Avatar, initialsOf } from './Avatar';
export { Sheet } from './Sheet';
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
export { AppTabBar } from './TabBar';
export { LoadingOverlay } from './LoadingOverlay';

