import React from 'react';
import { Text, View } from 'react-native';
import Svg, {
  Circle,
  Defs,
  G,
  LinearGradient,
  Path,
  Polygon,
  Rect,
  Stop,
} from 'react-native-svg';
import { useTheme } from '../../core/config/theme';

// ============================================================
// Logo UniPark+ vẽ bằng SVG nên tự đổi màu theo theme đang chọn.
// LogoMark: ô vuông bo góc kiểu icon ứng dụng (dùng ở màn đăng nhập)
// LogoWordmark: logo + chữ UniPark+ (dùng ở header, màn giới thiệu)
// ============================================================

export function LogoMark({ size = 76 }: { size?: number }) {
  const { palette } = useTheme();
  const radius = Math.round(size * 0.26);

  return (
    <Svg width={size} height={size} viewBox="0 0 120 120">
      <Defs>
        <LinearGradient id="uniparkHex" x1="0%" y1="0%" x2="100%" y2="100%">
          <Stop offset="0%" stopColor={palette.primary} />
          <Stop offset="100%" stopColor={palette.glassBase} />
        </LinearGradient>
      </Defs>

      <G>
        <Rect
          x="0"
          y="0"
          width="120"
          height="120"
          rx={(radius / size) * 120}
          fill={palette.primary}
          opacity={0.12}
        />
        <Polygon points="60,18 92,36 92,72 60,90 28,72 28,36" fill="url(#uniparkHex)" />
        <Path
          d="M 44 36 V 60 C 44 68.84 51.16 76 60 76 C 68.84 76 76 68.84 76 60 V 48 H 64 V 60 C 64 62.21 62.21 64 60 64 C 57.79 64 56 62.21 56 60 V 36 H 44 Z"
          fill="#ffffff"
        />
        <Path
          d="M 60 36 H 70 C 74.42 36 78 39.58 78 44 C 78 48.42 74.42 52 70 52 H 60 V 36 Z"
          fill={palette.primaryLight}
        />
        <G transform="translate(76, 18)">
          <Circle cx="10" cy="10" r="10" fill={palette.primaryLight} />
          <Path
            d="M 10 5 V 15 M 5 10 H 15"
            stroke={palette.glassDeep}
            strokeWidth="2.5"
            strokeLinecap="round"
          />
        </G>
      </G>
    </Svg>
  );
}

export function LogoWordmark({
  size = 36,
  onDark,
  tagline,
}: {
  size?: number;
  onDark?: boolean;
  tagline?: string;
}) {
  const { isGlass } = useTheme();
  const dark = onDark ?? isGlass;

  return (
    <View className="flex-row items-center gap-[10px]">
      <LogoMark size={size} />
      <View className="justify-center">
        <Text
          style={{ fontSize: size * 0.5 }}
          className={[
            'font-extrabold tracking-tighter',
            dark ? 'text-white' : 'text-ios-label',
          ].join(' ')}
        >
          UniPark
          <Text className={dark ? 'text-primary-light' : 'text-primary'}>+</Text>
        </Text>
        {!!tagline && (
          <Text
            className={[
              'text-[10px] font-semibold tracking-tight',
              dark ? 'text-white/60' : 'text-ios-secondary',
            ].join(' ')}
          >
            {tagline}
          </Text>
        )}
      </View>
    </View>
  );
}
