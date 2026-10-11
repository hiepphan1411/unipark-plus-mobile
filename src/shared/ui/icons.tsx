import React from "react";
import Svg, { Circle, G, Path, Rect } from "react-native-svg";

// ============================================================
// Bộ icon SVG dùng chung (thay cho lucide-react-native)
// Tất cả đều nhận { size, color, strokeWidth } để tô theo màu theme.
// ============================================================

export interface IconProps {
  size?: number;
  color?: string;
  strokeWidth?: number;
}

const Frame = ({
  size = 24,
  children,
}: {
  size?: number;
  children: React.ReactNode;
}) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    {children}
  </Svg>
);

const stroke = (color: string, width: number) => ({
  stroke: color,
  strokeWidth: width,
  strokeLinecap: "round" as const,
  strokeLinejoin: "round" as const,
});

export const HomeIcon = ({
  size,
  color = "#fff",
  strokeWidth = 2,
}: IconProps) => (
  <Frame size={size}>
    <Path d="M4 11l8-6.5 8 6.5" {...stroke(color, strokeWidth)} />
    <Path d="M6.2 10.2V19h11.6v-8.8" {...stroke(color, strokeWidth)} />
  </Frame>
);

export const HomeFilledIcon = ({ size = 24, color = "#00875a" }: IconProps) => (
  <Svg width={size} height={size} viewBox="0 0 24 24">
    <Path
      fill={color}
      d="M12 3.6 3.4 11a.9.9 0 0 0 .6 1.6h1.3V19a1.4 1.4 0 0 0 1.4 1.4h3.1v-5.1h4.4v5.1h3.1A1.4 1.4 0 0 0 18.7 19v-6.4H20a.9.9 0 0 0 .6-1.6z"
    />
  </Svg>
);

export const ClockIcon = ({
  size,
  color = "#fff",
  strokeWidth = 2,
}: IconProps) => (
  <Frame size={size}>
    <Circle cx="12" cy="12" r="8.5" {...stroke(color, strokeWidth)} />
    <Path d="M12 7.5v5l3.2 1.9" {...stroke(color, strokeWidth)} />
  </Frame>
);

export const WalletIcon = ({
  size,
  color = "#fff",
  strokeWidth = 2,
}: IconProps) => (
  <Frame size={size}>
    <Rect
      x="3"
      y="6"
      width="18"
      height="13"
      rx="3.2"
      {...stroke(color, strokeWidth)}
    />
    <Path d="M3 10h18M16.5 14.5v.01" {...stroke(color, strokeWidth)} />
  </Frame>
);

export const ShieldIcon = ({
  size,
  color = "#fff",
  strokeWidth = 2,
}: IconProps) => (
  <Frame size={size}>
    <Path
      d="M12 3l7.5 3v6c0 4.4-3.1 7.9-7.5 9-4.4-1.1-7.5-4.6-7.5-9V6z"
      {...stroke(color, strokeWidth)}
    />
    <Path d="M9 12.2l2.2 2.2 4-4.2" {...stroke(color, strokeWidth)} />
  </Frame>
);

export const QrIcon = ({
  size,
  color = "#fff",
  strokeWidth = 2,
}: IconProps) => (
  <Frame size={size}>
    <Path
      d="M4 8.5V6a2 2 0 0 1 2-2h2.5M15.5 4H18a2 2 0 0 1 2 2v2.5M20 15.5V18a2 2 0 0 1-2 2h-2.5M8.5 20H6a2 2 0 0 1-2-2v-2.5"
      {...stroke(color, strokeWidth)}
    />
    <Path d="M7.5 12h9" {...stroke(color, strokeWidth)} />
  </Frame>
);

export const BikeIcon = ({
  size,
  color = "#fff",
  strokeWidth = 1.8,
}: IconProps) => (
  <Frame size={size}>
    <Circle cx="7.5" cy="17" r="2.2" {...stroke(color, strokeWidth)} />
    <Circle cx="16.5" cy="17" r="2.2" {...stroke(color, strokeWidth)} />
    <Path
      d="M5.3 17H4v-3.4l2-4.6h7l3.4 4.6H20v3.4h-1.3M9.7 17h4.6"
      {...stroke(color, strokeWidth)}
    />
  </Frame>
);

export const CarIcon = ({
  size,
  color = "#fff",
  strokeWidth = 1.9,
}: IconProps) => (
  <Frame size={size}>
    <Path
      d="M4 16.5v2a1 1 0 0 1-1 1H2.5M20 16.5v2a1 1 0 0 0 1 1h.5"
      {...stroke(color, strokeWidth)}
    />
    <Path
      d="M3 16.5v-3.9l2-4.4a2 2 0 0 1 1.8-1.2h10.4A2 2 0 0 1 19 8.2l2 4.4v3.9a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1z"
      {...stroke(color, strokeWidth)}
    />
    <Path
      d="M3.6 12.6h16.8M7 15h1.6M15.4 15H17"
      {...stroke(color, strokeWidth)}
    />
  </Frame>
);

export const TrendIcon = ({
  size,
  color = "#34c759",
  strokeWidth = 2.4,
}: IconProps) => (
  <Frame size={size}>
    <Path d="M3 17l6-6 4 3.5L21 6" {...stroke(color, strokeWidth)} />
    <Path d="M15 6h6v6" {...stroke(color, strokeWidth)} />
  </Frame>
);

export const PlusIcon = ({
  size,
  color = "#fff",
  strokeWidth = 2.4,
}: IconProps) => (
  <Frame size={size}>
    <Path d="M12 5v14M5 12h14" {...stroke(color, strokeWidth)} />
  </Frame>
);

export const MinusIcon = ({
  size,
  color = "#fff",
  strokeWidth = 2.4,
}: IconProps) => (
  <Frame size={size}>
    <Path d="M5 12h14" {...stroke(color, strokeWidth)} />
  </Frame>
);

export const HistoryIcon = ({
  size,
  color = "#fff",
  strokeWidth = 2,
}: IconProps) => (
  <Frame size={size}>
    <Path d="M3.5 12a8.5 8.5 0 1 0 2.6-6.1" {...stroke(color, strokeWidth)} />
    <Path d="M3.5 4.5V9H8" {...stroke(color, strokeWidth)} />
    <Path d="M12 8v4.3l3 1.8" {...stroke(color, strokeWidth)} />
  </Frame>
);

export const EyeIcon = ({
  size,
  color = "#8e8e93",
  strokeWidth = 2,
}: IconProps) => (
  <Frame size={size}>
    <Path
      d="M2.5 12S5.8 5.8 12 5.8 21.5 12 21.5 12s-3.3 6.2-9.5 6.2S2.5 12 2.5 12z"
      {...stroke(color, strokeWidth)}
    />
    <Circle cx="12" cy="12" r="2.8" {...stroke(color, strokeWidth)} />
  </Frame>
);

export const EyeOffIcon = ({
  size,
  color = "#8e8e93",
  strokeWidth = 2,
}: IconProps) => (
  <Frame size={size}>
    <Path
      d="M2.5 12S5.8 5.8 12 5.8 21.5 12 21.5 12s-3.3 6.2-9.5 6.2S2.5 12 2.5 12z"
      {...stroke(color, strokeWidth)}
    />
    <Path d="M4 4l16 16" {...stroke(color, strokeWidth)} />
  </Frame>
);

export const CheckCircleIcon = ({
  size,
  color = "#30d158",
  strokeWidth = 2.1,
}: IconProps) => (
  <Frame size={size}>
    <Circle cx="12" cy="12" r="9" {...stroke(color, strokeWidth)} />
    <Path d="M8.3 12.3l2.5 2.4 4.9-5" {...stroke(color, strokeWidth)} />
  </Frame>
);

export const CheckIcon = ({
  size,
  color = "#fff",
  strokeWidth = 2.6,
}: IconProps) => (
  <Frame size={size}>
    <Path d="M5 12.5l4.5 4.5L19 7" {...stroke(color, strokeWidth)} />
  </Frame>
);

export const WarnIcon = ({
  size,
  color = "#ff9500",
  strokeWidth = 2,
}: IconProps) => (
  <Frame size={size}>
    <Path d="M12 4.5l8.5 15h-17z" {...stroke(color, strokeWidth)} />
    <Path d="M12 10v4.2M12 17.2v.01" {...stroke(color, strokeWidth)} />
  </Frame>
);

export const CardIcon = ({
  size,
  color = "#fff",
  strokeWidth = 2,
}: IconProps) => (
  <Frame size={size}>
    <Rect
      x="3"
      y="5"
      width="18"
      height="14"
      rx="3"
      {...stroke(color, strokeWidth)}
    />
    <Path d="M7 9.5h4M7 13.5h7" {...stroke(color, strokeWidth)} />
  </Frame>
);

export const CameraIcon = ({
  size,
  color = "#fff",
  strokeWidth = 2,
}: IconProps) => (
  <Frame size={size}>
    <Path
      d="M4 8h2.5l1.2-2h8.6l1.2 2H20a1 1 0 0 1 1 1v9a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V9a1 1 0 0 1 1-1Z"
      {...stroke(color, strokeWidth)}
    />
    <Circle cx="12" cy="13" r="3.3" {...stroke(color, strokeWidth)} />
  </Frame>
);

export const ImageIcon = ({
  size,
  color = "#fff",
  strokeWidth = 2,
}: IconProps) => (
  <Frame size={size}>
    <Rect x="3" y="4" width="18" height="16" rx="2.5" {...stroke(color, strokeWidth)} />
    <Circle cx="9" cy="10" r="1.6" {...stroke(color, strokeWidth)} />
    <Path d="m5 18 5.2-5.5a1.6 1.6 0 0 1 2.3-.05L15 15.5m2-2 1.6-1.7a1.6 1.6 0 0 1 2.3 0L21 12" {...stroke(color, strokeWidth)} />
  </Frame>
);

export const PinIcon = ({
  size,
  color = "#fff",
  strokeWidth = 2,
}: IconProps) => (
  <Frame size={size}>
    <Path
      d="M12 21s7-5.2 7-11a7 7 0 1 0-14 0c0 5.8 7 11 7 11z"
      {...stroke(color, strokeWidth)}
    />
    <Circle cx="12" cy="10" r="2.6" {...stroke(color, strokeWidth)} />
  </Frame>
);

export const DocIcon = ({
  size,
  color = "#fff",
  strokeWidth = 2,
}: IconProps) => (
  <Frame size={size}>
    <Path
      d="M4.5 19V5.8a1 1 0 0 1 1-1h8l5 5V19a1 1 0 0 1-1 1H5.5a1 1 0 0 1-1-1z"
      {...stroke(color, strokeWidth)}
    />
    <Path d="M8.5 13h7M8.5 16h5" {...stroke(color, strokeWidth)} />
  </Frame>
);

export const BellIcon = ({
  size,
  color = "#007a5e",
  strokeWidth = 1.9,
}: IconProps) => (
  <Frame size={size}>
    <Path
      d="M18 9a6 6 0 1 0-12 0c0 5-2 6-2 6h16s-2-1-2-6"
      {...stroke(color, strokeWidth)}
    />
    <Path d="M10.3 20a2 2 0 0 0 3.4 0" {...stroke(color, strokeWidth)} />
  </Frame>
);

export const ChevronRightIcon = ({
  size = 13,
  color = "#c7c7cc",
  strokeWidth = 2,
}: IconProps) => (
  <Svg width={(size * 8) / 14} height={size} viewBox="0 0 8 14" fill="none">
    <Path d="M1 1l6 6-6 6" {...stroke(color, strokeWidth)} />
  </Svg>
);

export const ChevronLeftIcon = ({
  size = 18,
  color = "#8e8e93",
  strokeWidth = 2.2,
}: IconProps) => (
  <Frame size={size}>
    <Path d="M15 5l-7 7 7 7" {...stroke(color, strokeWidth)} />
  </Frame>
);

export const MailIcon = ({
  size,
  color = "#8e8e93",
  strokeWidth = 1.9,
}: IconProps) => (
  <Frame size={size}>
    <Rect
      x="3"
      y="5.5"
      width="18"
      height="13"
      rx="3"
      {...stroke(color, strokeWidth)}
    />
    <Path d="M4.5 8l7.5 5 7.5-5" {...stroke(color, strokeWidth)} />
  </Frame>
);

export const LockIcon = ({
  size,
  color = "#8e8e93",
  strokeWidth = 1.9,
}: IconProps) => (
  <Frame size={size}>
    <Rect
      x="4.5"
      y="10"
      width="15"
      height="10"
      rx="3"
      {...stroke(color, strokeWidth)}
    />
    <Path d="M8 10V7.8a4 4 0 0 1 8 0V10" {...stroke(color, strokeWidth)} />
  </Frame>
);

export const UserIcon = ({
  size,
  color = "#8e8e93",
  strokeWidth = 1.9,
}: IconProps) => (
  <Frame size={size}>
    <Circle cx="12" cy="8.5" r="3.8" {...stroke(color, strokeWidth)} />
    <Path d="M4.8 19.5a7.4 7.4 0 0 1 14.4 0" {...stroke(color, strokeWidth)} />
  </Frame>
);

export const CalendarIcon = ({
  size,
  color = "#8e8e93",
  strokeWidth = 1.9,
}: IconProps) => (
  <Frame size={size}>
    <Rect
      x="3.5"
      y="5"
      width="17"
      height="15"
      rx="3"
      {...stroke(color, strokeWidth)}
    />
    <Path d="M3.5 9.8h17M8 3.5V6M16 3.5V6" {...stroke(color, strokeWidth)} />
  </Frame>
);

export const SettingsIcon = ({
  size,
  color = "#fff",
  strokeWidth = 1.9,
}: IconProps) => (
  <Frame size={size}>
    <Circle cx="12" cy="12" r="3" {...stroke(color, strokeWidth)} />
    <Path
      d="M19.4 13.5a1.6 1.6 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.6 1.6 0 0 0-1.8-.3 1.6 1.6 0 0 0-1 1.5v.2a2 2 0 1 1-4 0v-.1a1.6 1.6 0 0 0-1-1.5 1.6 1.6 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.6 1.6 0 0 0 .3-1.8 1.6 1.6 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.6 1.6 0 0 0 1.5-1 1.6 1.6 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.6 1.6 0 0 0 1.8.3h.1a1.6 1.6 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.6 1.6 0 0 0 1 1.5 1.6 1.6 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.6 1.6 0 0 0-.3 1.8v.1a1.6 1.6 0 0 0 1.5 1h.2a2 2 0 1 1 0 4h-.1a1.6 1.6 0 0 0-1.5 1z"
      {...stroke(color, strokeWidth)}
    />
  </Frame>
);

export const PaletteIcon = ({
  size,
  color = "#fff",
  strokeWidth = 1.9,
}: IconProps) => (
  <Frame size={size}>
    <Path
      d="M12 3.5a8.5 8.5 0 1 0 0 17c1.2 0 2-.8 2-1.8 0-.5-.2-.9-.5-1.2-.3-.4-.5-.8-.5-1.2 0-1 .8-1.8 1.8-1.8H16a4.5 4.5 0 0 0 4.5-4.5c0-3.7-3.8-6.5-8.5-6.5z"
      {...stroke(color, strokeWidth)}
    />
    <Circle cx="8" cy="11" r="1.1" fill={color} />
    <Circle cx="11" cy="7.6" r="1.1" fill={color} />
    <Circle cx="15.4" cy="8.6" r="1.1" fill={color} />
  </Frame>
);

export const LayersIcon = ({
  size,
  color = "#fff",
  strokeWidth = 1.9,
}: IconProps) => (
  <Frame size={size}>
    <Path d="M12 3.8 3.6 8l8.4 4.2L20.4 8z" {...stroke(color, strokeWidth)} />
    <Path
      d="M3.6 12.4 12 16.6l8.4-4.2M3.6 16.4 12 20.6l8.4-4.2"
      {...stroke(color, strokeWidth)}
    />
  </Frame>
);

export const GlobeIcon = ({
  size,
  color = "#fff",
  strokeWidth = 1.9,
}: IconProps) => (
  <Frame size={size}>
    <Circle cx="12" cy="12" r="8.6" {...stroke(color, strokeWidth)} />
    <Path d="M3.6 12h16.8" {...stroke(color, strokeWidth)} />
    <Path
      d="M12 3.4c2.2 2.4 3.3 5.4 3.3 8.6s-1.1 6.2-3.3 8.6c-2.2-2.4-3.3-5.4-3.3-8.6S9.8 5.8 12 3.4z"
      {...stroke(color, strokeWidth)}
    />
  </Frame>
);

export const ServerIcon = ({
  size,
  color = "#fff",
  strokeWidth = 1.9,
}: IconProps) => (
  <Frame size={size}>
    <Rect
      x="3.5"
      y="4.5"
      width="17"
      height="6"
      rx="2"
      {...stroke(color, strokeWidth)}
    />
    <Rect
      x="3.5"
      y="13.5"
      width="17"
      height="6"
      rx="2"
      {...stroke(color, strokeWidth)}
    />
    <Path d="M7.2 7.5v.01M7.2 16.5v.01" {...stroke(color, strokeWidth)} />
  </Frame>
);

export const LogoutIcon = ({
  size,
  color = "#ff3b30",
  strokeWidth = 1.9,
}: IconProps) => (
  <Frame size={size}>
    <Path
      d="M14.5 4.5h3a2 2 0 0 1 2 2v11a2 2 0 0 1-2 2h-3"
      {...stroke(color, strokeWidth)}
    />
    <Path d="M10 8.5 6 12l4 3.5M6 12h9" {...stroke(color, strokeWidth)} />
  </Frame>
);

export const SparkleIcon = ({
  size,
  color = "#fff",
  strokeWidth = 1.9,
}: IconProps) => (
  <Frame size={size}>
    <Path
      d="M12 3.5 13.8 9 19 10.8 13.8 12.6 12 18l-1.8-5.4L5 10.8 10.2 9z"
      {...stroke(color, strokeWidth)}
    />
    <Path
      d="M18.5 16.5 19.3 18.7 21.5 19.5 19.3 20.3 18.5 22.5 17.7 20.3 15.5 19.5 17.7 18.7z"
      {...stroke(color, strokeWidth)}
    />
  </Frame>
);

export const SearchIcon = ({
  size,
  color = "#8e8e93",
  strokeWidth = 2,
}: IconProps) => (
  <Frame size={size}>
    <Circle cx="11" cy="11" r="6.6" {...stroke(color, strokeWidth)} />
    <Path d="M15.8 15.8 20 20" {...stroke(color, strokeWidth)} />
  </Frame>
);

export const CloseIcon = ({
  size,
  color = "#8e8e93",
  strokeWidth = 2.2,
}: IconProps) => (
  <Frame size={size}>
    <Path d="M6 6l12 12M18 6 6 18" {...stroke(color, strokeWidth)} />
  </Frame>
);

export const AppleIcon = ({ size = 18, color = "#fff" }: IconProps) => (
  <Svg width={size} height={size} viewBox="0 0 24 24">
    <G fill={color}>
      <Path d="M16.3 12.7c0-2.2 1.8-3.3 1.9-3.4-1-1.5-2.6-1.7-3.2-1.7-1.4-.1-2.7.8-3.3.8-.7 0-1.7-.8-2.8-.8-1.5 0-2.8.8-3.6 2.1-1.5 2.6-.4 6.5 1.1 8.7.7 1 1.6 2.2 2.7 2.2 1.1 0 1.5-.7 2.8-.7s1.6.7 2.8.7c1.1 0 1.9-1.1 2.6-2.1.8-1.2 1.1-2.4 1.2-2.4-.1 0-2.2-.9-2.2-3.4z" />
      <Path d="M14.3 6.2c.6-.7 1-1.7.9-2.7-.9 0-2 .6-2.6 1.3-.6.6-1.1 1.7-.9 2.6 1 .1 2-.5 2.6-1.2z" />
    </G>
  </Svg>
);

// ------------------------------------------------------------
// Bổ sung cho các màn mới: quét NFC, lịch sử, ví & gói, sổ uy tín,
// sắp xếp menu truy cập nhanh và trung tâm thông báo.
// ------------------------------------------------------------

export const NfcIcon = ({
  size,
  color = "#fff",
  strokeWidth = 1.9,
}: IconProps) => (
  <Frame size={size}>
    <Path d="M13.2 2.8a13 13 0 0 1 0 18.4" {...stroke(color, strokeWidth)} />
    <Path
      d="M10.4 5.6a9 9 0 0 1 0 12.8"
      {...stroke(color, strokeWidth * 0.95)}
    />
    <Path d="M7.5 8.5a5 5 0 0 1 0 7" {...stroke(color, strokeWidth * 0.9)} />
  </Frame>
);
export const PhoneTapIcon = ({
  size,
  color = "#fff",
  strokeWidth = 1.9,
}: IconProps) => (
  <Frame size={size}>
    <Rect
      x="6"
      y="2.8"
      width="9"
      height="18.4"
      rx="2.6"
      {...stroke(color, strokeWidth)}
    />
    <Path d="M9.6 5.6h1.8" {...stroke(color, strokeWidth)} />
    <Path d="M18 8.6a5 5 0 0 1 0 6.8" {...stroke(color, strokeWidth)} />
    <Path d="M20.8 6a8.6 8.6 0 0 1 0 12" {...stroke(color, strokeWidth)} />
  </Frame>
);

export const ArrowDownLeftIcon = ({
  size,
  color = "#fff",
  strokeWidth = 2.1,
}: IconProps) => (
  <Frame size={size}>
    <Path d="M17 7 7 17" {...stroke(color, strokeWidth)} />
    <Path d="M15.4 17H7V8.6" {...stroke(color, strokeWidth)} />
  </Frame>
);

export const ArrowUpRightIcon = ({
  size,
  color = "#fff",
  strokeWidth = 2.1,
}: IconProps) => (
  <Frame size={size}>
    <Path d="M7 17 17 7" {...stroke(color, strokeWidth)} />
    <Path d="M8.6 7H17v8.4" {...stroke(color, strokeWidth)} />
  </Frame>
);

export const ArrowRightIcon = ({
  size,
  color = "#fff",
  strokeWidth = 2.1,
}: IconProps) => (
  <Frame size={size}>
    <Path
      d="M5 12h13M12.6 6.2 18.4 12l-5.8 5.8"
      {...stroke(color, strokeWidth)}
    />
  </Frame>
);

export const ArrowUpIcon = ({
  size,
  color = "#fff",
  strokeWidth = 2.2,
}: IconProps) => (
  <Frame size={size}>
    <Path d="M12 19V5M6.2 10.8 12 5l5.8 5.8" {...stroke(color, strokeWidth)} />
  </Frame>
);

export const ArrowDownIcon = ({
  size,
  color = "#fff",
  strokeWidth = 2.2,
}: IconProps) => (
  <Frame size={size}>
    <Path d="M12 5v14M6.2 13.2 12 19l5.8-5.8" {...stroke(color, strokeWidth)} />
  </Frame>
);

export const ChevronDownIcon = ({
  size = 14,
  color = "#8e8e93",
  strokeWidth = 2.2,
}: IconProps) => (
  <Frame size={size}>
    <Path d="M5 9l7 7 7-7" {...stroke(color, strokeWidth)} />
  </Frame>
);

export const MinusCircleIcon = ({
  size,
  color = "#ff3b30",
  strokeWidth = 2,
}: IconProps) => (
  <Frame size={size}>
    <Circle cx="12" cy="12" r="8.6" {...stroke(color, strokeWidth)} />
    <Path d="M8.4 12h7.2" {...stroke(color, strokeWidth)} />
  </Frame>
);

export const PlusCircleIcon = ({
  size,
  color = "#fff",
  strokeWidth = 2,
}: IconProps) => (
  <Frame size={size}>
    <Circle cx="12" cy="12" r="8.6" {...stroke(color, strokeWidth)} />
    <Path d="M12 8.4v7.2M8.4 12h7.2" {...stroke(color, strokeWidth)} />
  </Frame>
);

export const BankIcon = ({
  size,
  color = "#fff",
  strokeWidth = 1.9,
}: IconProps) => (
  <Frame size={size}>
    <Path d="M3.6 9.6 12 4.6l8.4 5" {...stroke(color, strokeWidth)} />
    <Path
      d="M5.6 10.4v7.2M10 10.4v7.2M14 10.4v7.2M18.4 10.4v7.2"
      {...stroke(color, strokeWidth)}
    />
    <Path d="M3.4 19.6h17.2" {...stroke(color, strokeWidth)} />
  </Frame>
);

export const ReceiptIcon = ({
  size,
  color = "#fff",
  strokeWidth = 1.9,
}: IconProps) => (
  <Frame size={size}>
    <Path
      d="M5.5 3.8h13v16.4l-2.2-1.5-2.2 1.5-2.1-1.5-2.2 1.5-2.2-1.5-2.1 1.5z"
      {...stroke(color, strokeWidth)}
    />
    <Path d="M9 9h6M9 13h4" {...stroke(color, strokeWidth)} />
  </Frame>
);

export const TicketIcon = ({
  size,
  color = "#fff",
  strokeWidth = 1.9,
}: IconProps) => (
  <Frame size={size}>
    <Path
      d="M4 8.6V6.8a1 1 0 0 1 1-1h14a1 1 0 0 1 1 1v1.8a2.6 2.6 0 0 0 0 5.2v3.4a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1v-3.4a2.6 2.6 0 0 0 0-5.2z"
      {...stroke(color, strokeWidth)}
    />
    <Path d="M13.6 8.4v1.8M13.6 13.4v1.8" {...stroke(color, strokeWidth)} />
  </Frame>
);

export const InfinityIcon = ({
  size,
  color = "#fff",
  strokeWidth = 1.9,
}: IconProps) => (
  <Frame size={size}>
    <Path
      d="M8.4 15.2a3.2 3.2 0 1 1 0-6.4c2.4 0 3 1.9 4.8 3.2s2.4 3.2 4.8 3.2a3.2 3.2 0 1 0 0-6.4c-2.4 0-3 1.9-4.8 3.2s-2.4 3.2-4.8 3.2z"
      {...stroke(color, strokeWidth)}
    />
  </Frame>
);

export const BoltIcon = ({
  size,
  color = "#fff",
  strokeWidth = 1.9,
}: IconProps) => (
  <Frame size={size}>
    <Path
      d="M13.4 2.8 5 13.6h5.6l-.9 7.6L18.6 10H13z"
      {...stroke(color, strokeWidth)}
    />
  </Frame>
);

export const StarIcon = ({
  size,
  color = "#ffcc00",
  strokeWidth = 1.9,
}: IconProps) => (
  <Frame size={size}>
    <Path
      d="m12 3.6 2.6 5.4 5.9.8-4.3 4.1 1.1 5.9L12 17l-5.3 2.8 1.1-5.9L3.5 9.8l5.9-.8z"
      {...stroke(color, strokeWidth)}
    />
  </Frame>
);

export const AwardIcon = ({
  size,
  color = "#fff",
  strokeWidth = 1.9,
}: IconProps) => (
  <Frame size={size}>
    <Circle cx="12" cy="9" r="5.4" {...stroke(color, strokeWidth)} />
    <Path
      d="m8.8 13.6-1.3 6.8 4.5-2.4 4.5 2.4-1.3-6.8"
      {...stroke(color, strokeWidth)}
    />
  </Frame>
);

export const LeafIcon = ({
  size,
  color = "#34c759",
  strokeWidth = 1.9,
}: IconProps) => (
  <Frame size={size}>
    <Path
      d="M20 4.4c0 8.4-4.2 12.6-10.4 12.6a5.2 5.2 0 0 1-5.2-5.2C4.4 6.8 10.4 4.4 20 4.4z"
      {...stroke(color, strokeWidth)}
    />
    <Path
      d="M4.6 19.6C7.4 14 11.2 10.8 16 9.2"
      {...stroke(color, strokeWidth)}
    />
  </Frame>
);

export const InfoIcon = ({
  size,
  color = "#8e8e93",
  strokeWidth = 1.9,
}: IconProps) => (
  <Frame size={size}>
    <Circle cx="12" cy="12" r="8.6" {...stroke(color, strokeWidth)} />
    <Path d="M12 11v5.2M12 7.9v.01" {...stroke(color, strokeWidth)} />
  </Frame>
);

export const InboxIcon = ({
  size,
  color = "#fff",
  strokeWidth = 1.9,
}: IconProps) => (
  <Frame size={size}>
    <Path
      d="M3.6 13.4 6 5.4a1.6 1.6 0 0 1 1.5-1.1h9a1.6 1.6 0 0 1 1.5 1.1l2.4 8"
      {...stroke(color, strokeWidth)}
    />
    <Path
      d="M3.6 13.4h4.2a1 1 0 0 1 .9.6 3.6 3.6 0 0 0 6.6 0 1 1 0 0 1 .9-.6h4.2v4.4a1.9 1.9 0 0 1-1.9 1.9H5.5a1.9 1.9 0 0 1-1.9-1.9z"
      {...stroke(color, strokeWidth)}
    />
  </Frame>
);

export const IdCardIcon = ({
  size,
  color = "#fff",
  strokeWidth = 1.9,
}: IconProps) => (
  <Frame size={size}>
    <Rect
      x="3"
      y="5.4"
      width="18"
      height="13.2"
      rx="2.6"
      {...stroke(color, strokeWidth)}
    />
    <Circle cx="8.8" cy="11" r="2" {...stroke(color, strokeWidth)} />
    <Path
      d="M5.6 15.8a3.6 3.6 0 0 1 6.4 0M14.6 10.2h3.8M14.6 13.4h3"
      {...stroke(color, strokeWidth)}
    />
  </Frame>
);

export const PhoneIcon = ({
  size,
  color = "#fff",
  strokeWidth = 1.9,
}: IconProps) => (
  <Frame size={size}>
    <Path
      d="M8.2 3.8 10 7.4l-1.9 1.7a11 11 0 0 0 4.8 4.8l1.7-1.9 3.6 1.8v3.1a1.8 1.8 0 0 1-2 1.8C9.5 18.1 5.9 14.5 4.2 5.8a1.8 1.8 0 0 1 1.8-2z"
      {...stroke(color, strokeWidth)}
    />
  </Frame>
);

export const EditIcon = ({
  size,
  color = "#fff",
  strokeWidth = 1.9,
}: IconProps) => (
  <Frame size={size}>
    <Path
      d="M15.2 5.2l3.6 3.6M4.5 19.5l1-4.4L16.3 4.3a1.7 1.7 0 0 1 2.4 0l1 1a1.7 1.7 0 0 1 0 2.4L8.9 18.5z"
      {...stroke(color, strokeWidth)}
    />
  </Frame>
);

export const CopyIcon = ({
  size,
  color = "#fff",
  strokeWidth = 1.9,
}: IconProps) => (
  <Frame size={size}>
    <Rect x="8.5" y="8.5" width="11.5" height="11.5" rx="2.6" {...stroke(color, strokeWidth)} />
    <Path
      d="M15.5 8.5V6.6A2.6 2.6 0 0 0 12.9 4H6.6A2.6 2.6 0 0 0 4 6.6v6.3a2.6 2.6 0 0 0 2.6 2.6h1.9"
      {...stroke(color, strokeWidth)}
    />
  </Frame>
);

export const DownloadIcon = ({
  size,
  color = "#fff",
  strokeWidth = 2,
}: IconProps) => (
  <Frame size={size}>
    <Path d="M12 4v11m0 0-4.2-4.2M12 15l4.2-4.2" {...stroke(color, strokeWidth)} />
    <Path d="M5 16.5v1.4A2.1 2.1 0 0 0 7.1 20h9.8a2.1 2.1 0 0 0 2.1-2.1v-1.4" {...stroke(color, strokeWidth)} />
  </Frame>
);
