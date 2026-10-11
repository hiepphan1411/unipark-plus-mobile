import React, { createContext, useContext, useId, useMemo } from 'react';
import { Image, Platform, StyleSheet, View } from 'react-native';
import type { ImageStyle, ViewStyle } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import Svg, {
  Circle,
  Defs,
  Path,
  RadialGradient,
  Rect,
  Stop,
  LinearGradient as SvgLinearGradient,
} from 'react-native-svg';
import type { CardStyleId } from '../../core/config/home-appearance';
import { shiftHue, useSettingsStore, useTheme, withAlpha } from '../../core/config/theme';
import { useHeroImage } from '../hooks/use-hero-image';
import type { ButtonVariant } from './Button';

// ============================================================
// Thẻ tổng quan nổi bật (số dư ví, điểm uy tín, thống kê tháng). Người dùng chọn một trong
// sáu kiểu trong "Tuỳ chỉnh trang chủ" (xem home-appearance.ts); mọi thẻ tóm tắt đổi theo.
//
// Nội dung bên trong KHÔNG tự chọn màu chữ: đọc `useFeatureCardTheme()` - mỗi kiểu nền có bộ
// class chữ/vạch/ô chọn và variant nút riêng (chữ trắng trên Titan, chữ tối trên Xà cừ…).
// Metric/VerticalDivider tự đọc context này nên đặt vào thẻ là đúng màu.
//
// Hoa văn vẽ bằng SVG từ màu nhấn nên đổi theme hay bật chế độ tối là tự khớp. Chỉ dùng cho
// thẻ tóm tắt đầu màn; danh sách bên dưới vẫn là thẻ thường để màn hình không bị rối.
// ============================================================

export type CardPatternVariant = 'rings' | 'waves';

type FeatureCardTone = 'accent' | 'dark' | 'light' | 'surface';

const STYLE_TONE: Record<CardStyleId, FeatureCardTone> = {
  accent: 'accent',
  aurora: 'dark',
  titanium: 'dark',
  holo: 'light',
  glass: 'surface',
  minimal: 'surface',
};

export interface FeatureCardTheme {
  styleId: CardStyleId;
  /** Chữ chính. */
  text: string;
  /** Chữ phụ (nhãn, mô tả). */
  muted: string;
  /** Con số lớn (số dư, điểm). */
  highlight: string;
  /** Liên kết chữ ("Chi tiết") - cùng màu với `foreground` để chữ và mũi tên khớp nhau. */
  link: string;
  /** Nền của vạch kẻ ngang/dọc. */
  divider: string;
  /** Nền khối giữ chỗ lúc đang tải (Skeleton). */
  skeleton: string;
  /** Ô chọn (mức nạp nhanh): thường / đang chọn, và màu chữ tương ứng. */
  chip: string;
  chipActive: string;
  chipText: string;
  chipActiveText: string;
  primaryButton: ButtonVariant;
  secondaryButton: ButtonVariant;
  /** Màu JS cho icon, vòng tiến trình. */
  foreground: string;
  foregroundTrack: string;
}

const FeatureCardContext = createContext<FeatureCardTheme | null>(null);

/** Bộ màu cho nội dung đặt trong FeatureCard; null khi không nằm trong thẻ. */
export function useFeatureCardTheme(): FeatureCardTheme | null {
  return useContext(FeatureCardContext);
}

/** Id cho gradient SVG: trên web id là toàn cục, nên mỗi thẻ cần id riêng và không có dấu ':'. */
function useSvgId(prefix: string): (name: string) => string {
  const raw = useId().replace(/[^a-zA-Z0-9]/g, '');
  return (name) => `${prefix}${raw}${name}`;
}

const FILL: ViewStyle = { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 };
/** Ảnh nền kính phóng to một chút để mép mờ (mép ảnh khi làm mờ bị nhạt) nằm ngoài thẻ. */
const BLURRED_IMAGE: ImageStyle = {
  position: 'absolute',
  top: 0,
  left: 0,
  right: 0,
  bottom: 0,
  transform: [{ scale: 1.25 }],
};

// ------------------------------------------------------------
// Sáu kiểu nền
// ------------------------------------------------------------

/** Màu nhấn: nền đặc + vòng đồng tâm ở góc (thẻ ví) hoặc đường đồng mức (thẻ thống kê). */
function AccentBackground({ variant }: { variant: CardPatternVariant }) {
  const { palette, isDark } = useTheme();
  const line = palette.onPrimary;

  return (
    <>
      {/* Chế độ tối dùng primary-dark: màu nhấn bản tối sáng hơn để làm chữ trên nền đen, đem
          làm nền thẻ thì chữ trắng bên trên lại thiếu tương phản. */}
      <View style={FILL} className={isDark ? 'bg-primary-dark' : 'bg-primary'} />
      <Svg
        pointerEvents="none"
        width="100%"
        height="100%"
        viewBox="0 0 360 220"
        preserveAspectRatio="xMidYMid slice"
        style={FILL}
      >
        {variant === 'rings' ? (
          <>
            <Circle cx={330} cy={-6} r={150} fill={palette.glassDeep} opacity={0.22} />
            <Circle cx={-10} cy={250} r={110} fill={line} opacity={0.07} />
            {[0, 1, 2, 3, 4, 5].map((index) => (
              <Circle
                key={index}
                cx={330}
                cy={-6}
                r={58 + index * 26}
                stroke={line}
                strokeOpacity={0.13}
                strokeWidth={1}
                fill="none"
              />
            ))}
          </>
        ) : (
          <>
            <Circle cx={360} cy={230} r={150} fill={palette.glassDeep} opacity={0.2} />
            {[0, 1, 2, 3, 4, 5, 6].map((index) => {
              const y = 120 + index * 16;
              return (
                <Path
                  key={index}
                  d={`M -20 ${y} C 70 ${y - 46}, 150 ${y + 34}, 230 ${y - 10} S 340 ${y - 40}, 390 ${y - 6}`}
                  stroke={line}
                  strokeOpacity={0.12}
                  strokeWidth={1}
                  fill="none"
                />
              );
            })}
          </>
        )}
      </Svg>
    </>
  );
}

/** Cực quang: nền đêm, ba quầng sáng lấy từ màu nhấn và hai sắc lệch của nó. */
function AuroraBackground() {
  const { palette } = useTheme();
  const id = useSvgId('aurora');
  const glows = [0, 70, -60].map((degrees) => shiftHue(palette.primary, degrees));

  return (
    <Svg
      pointerEvents="none"
      width="100%"
      height="100%"
      viewBox="0 0 360 220"
      preserveAspectRatio="xMidYMid slice"
      style={FILL}
    >
      <Defs>
        {glows.map((color, index) => (
          <RadialGradient key={index} id={id(`g${index}`)} cx="50%" cy="50%" r="50%">
            <Stop offset="0" stopColor={color} stopOpacity={0.95} />
            <Stop offset="0.55" stopColor={color} stopOpacity={0.35} />
            <Stop offset="1" stopColor={color} stopOpacity={0} />
          </RadialGradient>
        ))}
      </Defs>
      <Rect x={0} y={0} width={360} height={220} fill="#07070f" />
      <Circle cx={40} cy={30} r={190} fill={`url(#${id('g0')})`} />
      <Circle cx={340} cy={230} r={200} fill={`url(#${id('g1')})`} />
      <Circle cx={310} cy={-10} r={130} fill={`url(#${id('g2')})`} />
      {/* vài đốm sao để nền tối không bị phẳng */}
      {[
        [210, 34],
        [262, 88],
        [128, 150],
        [300, 140],
        [176, 70],
        [62, 182],
      ].map(([cx, cy]) => (
        <Circle key={`${cx}-${cy}`} cx={cx} cy={cy} r={1.1} fill="#ffffff" opacity={0.55} />
      ))}
    </Svg>
  );
}

/** Liquid Glass: ảnh nền trang chủ làm mờ, phủ lớp kính, viền tóc và vệt chóa mép trên. */
function GlassBackground() {
  const { isDark } = useTheme();
  const hero = useHeroImage();

  return (
    <>
      <Image
        source={hero.thumb}
        blurRadius={Platform.OS === 'android' ? 12 : 24}
        resizeMode="cover"
        style={BLURRED_IMAGE}
        accessibilityIgnoresInvertColors
      />
      <View style={FILL} className="bg-ios-card/[0.52]" />
      <LinearGradient
        pointerEvents="none"
        colors={
          isDark
            ? ['rgba(255,255,255,0.12)', 'rgba(255,255,255,0)']
            : ['rgba(255,255,255,0.6)', 'rgba(255,255,255,0)']
        }
        style={{ position: 'absolute', top: 0, left: 0, right: 0, height: '60%' }}
      />
      <View
        pointerEvents="none"
        style={FILL}
        className={['rounded-[26px] border', isDark ? 'border-white/[0.14]' : 'border-white/70'].join(
          ' '
        )}
      />
    </>
  );
}

/** Đường kẻ ngang mảnh như kim loại chải xước - gộp một Path để không sinh hàng chục node. */
const BRUSHED_PATH = Array.from({ length: 74 }, (_, index) => `M0 ${index * 3} H360`).join(' ');

/** Titan: kim loại xám than, vân chải xước và một vệt sáng chéo. */
function TitaniumBackground() {
  const id = useSvgId('titan');

  return (
    <Svg
      pointerEvents="none"
      width="100%"
      height="100%"
      viewBox="0 0 360 220"
      preserveAspectRatio="xMidYMid slice"
      style={FILL}
    >
      <Defs>
        <SvgLinearGradient id={id('metal')} x1="0" y1="0" x2="1" y2="1">
          <Stop offset="0" stopColor="#56565c" />
          <Stop offset="0.42" stopColor="#2a2a2e" />
          <Stop offset="1" stopColor="#0c0c0e" />
        </SvgLinearGradient>
        <SvgLinearGradient id={id('sheen')} x1="0" y1="0" x2="1" y2="0">
          <Stop offset="0" stopColor="#ffffff" stopOpacity={0} />
          <Stop offset="0.5" stopColor="#ffffff" stopOpacity={0.16} />
          <Stop offset="1" stopColor="#ffffff" stopOpacity={0} />
        </SvgLinearGradient>
      </Defs>
      <Rect x={0} y={0} width={360} height={220} fill={`url(#${id('metal')})`} />
      <Path d={BRUSHED_PATH} stroke="#ffffff" strokeOpacity={0.035} strokeWidth={1} />
      <Rect
        x={150}
        y={-80}
        width={70}
        height={400}
        fill={`url(#${id('sheen')})`}
        transform="rotate(28 185 110)"
      />
    </Svg>
  );
}

/** Đường chéo mảnh như lớp foil của thẻ xà cừ. */
const FOIL_PATH = Array.from(
  { length: 40 },
  (_, index) => `M${index * 14 - 220} 0 L${index * 14} 220`
).join(' ');

/** Xà cừ: ánh nhiều màu nhạt (hồng, tím, xanh trời, bạc hà) với vệt bóng trắng - chữ tối. */
function HoloBackground() {
  const { isDark } = useTheme();
  const id = useSvgId('holo');

  return (
    <Svg
      pointerEvents="none"
      width="100%"
      height="100%"
      viewBox="0 0 360 220"
      preserveAspectRatio="xMidYMid slice"
      style={FILL}
    >
      <Defs>
        <SvgLinearGradient id={id('base')} x1="0" y1="0" x2="1" y2="1">
          <Stop offset="0" stopColor="#ffd3ec" />
          <Stop offset="0.32" stopColor="#e2d3ff" />
          <Stop offset="0.64" stopColor="#c6efff" />
          <Stop offset="1" stopColor="#d4ffe6" />
        </SvgLinearGradient>
        <RadialGradient id={id('shine')} cx="22%" cy="0%" r="70%">
          <Stop offset="0" stopColor="#ffffff" stopOpacity={0.85} />
          <Stop offset="1" stopColor="#ffffff" stopOpacity={0} />
        </RadialGradient>
      </Defs>
      <Rect x={0} y={0} width={360} height={220} fill={`url(#${id('base')})`} />
      <Path d={FOIL_PATH} stroke="#ffffff" strokeOpacity={0.35} strokeWidth={1} />
      <Rect x={0} y={0} width={360} height={220} fill={`url(#${id('shine')})`} />
      {/* Nền tối: hạ độ sáng một chút để thẻ không loá giữa màn hình đen */}
      {isDark && <Rect x={0} y={0} width={360} height={220} fill="#000000" opacity={0.1} />}
    </Svg>
  );
}

/** Tối giản: nền thẻ thường ánh màu nhấn, lưới chấm mảnh, viền màu nhấn nhạt. */
function MinimalBackground() {
  const { palette } = useTheme();
  const dots = useMemo(() => {
    const parts: string[] = [];
    for (let x = 8; x < 360; x += 14) {
      for (let y = 8; y < 220; y += 14) {
        parts.push(`M${x} ${y} h0.01`);
      }
    }
    return parts.join(' ');
  }, []);

  return (
    <>
      <View style={FILL} className="bg-ios-card" />
      <View style={FILL} className="bg-primary/[0.07]" />
      <Svg
        pointerEvents="none"
        width="100%"
        height="100%"
        viewBox="0 0 360 220"
        preserveAspectRatio="xMidYMid slice"
        style={FILL}
      >
        <Path
          d={dots}
          stroke={palette.primary}
          strokeOpacity={0.22}
          strokeWidth={2.2}
          strokeLinecap="round"
        />
      </Svg>
      <View pointerEvents="none" style={FILL} className="rounded-[26px] border border-primary/20" />
    </>
  );
}

// ------------------------------------------------------------
// Thẻ
// ------------------------------------------------------------

function useCardTheme(styleId: CardStyleId): FeatureCardTheme {
  const { palette } = useTheme();

  return useMemo(() => {
    switch (STYLE_TONE[styleId]) {
      case 'accent':
        return {
          styleId,
          text: 'text-on-primary',
          muted: 'text-on-primary/80',
          highlight: 'text-on-primary',
          link: 'text-on-primary',
          divider: 'bg-on-primary/25',
          skeleton: 'bg-on-primary/25',
          chip: 'border-transparent bg-on-primary/[0.14]',
          chipActive: 'border-on-primary bg-on-primary/[0.28]',
          chipText: 'text-on-primary',
          chipActiveText: 'text-on-primary',
          primaryButton: 'contrast',
          secondaryButton: 'translucent',
          foreground: palette.onPrimary,
          foregroundTrack: withAlpha(palette.onPrimary, 0.22),
        };
      case 'dark':
        return {
          styleId,
          text: 'text-white',
          muted: 'text-white/70',
          highlight: 'text-white',
          link: 'text-white',
          divider: 'bg-white/20',
          skeleton: 'bg-white/20',
          chip: 'border-transparent bg-white/[0.1]',
          chipActive: 'border-white bg-white/[0.22]',
          chipText: 'text-white',
          chipActiveText: 'text-white',
          primaryButton: 'primary',
          secondaryButton: 'onDark',
          foreground: '#ffffff',
          foregroundTrack: 'rgba(255,255,255,0.18)',
        };
      case 'light':
        return {
          styleId,
          text: 'text-black/85',
          muted: 'text-black/55',
          highlight: 'text-black/90',
          link: 'text-black/85',
          divider: 'bg-black/15',
          skeleton: 'bg-black/10',
          chip: 'border-transparent bg-black/[0.06]',
          chipActive: 'border-black/70 bg-white/70',
          chipText: 'text-black/80',
          chipActiveText: 'text-black/90',
          primaryButton: 'ink',
          secondaryButton: 'onLight',
          foreground: '#1c1c1e',
          foregroundTrack: 'rgba(0,0,0,0.12)',
        };
      case 'surface':
        return {
          styleId,
          text: 'text-ios-label',
          // Kính nằm trên ảnh mờ nên xám hệ thống bị chìm - dùng màu chữ chính giảm độ đậm.
          muted: styleId === 'glass' ? 'text-ios-label/60' : 'text-ios-secondary',
          highlight: styleId === 'minimal' ? 'text-primary' : 'text-ios-label',
          link: 'text-primary',
          divider: 'bg-ios-separator',
          skeleton: 'bg-ios-ink/10',
          chip: 'border-transparent bg-ios-fill',
          chipActive: 'border-primary bg-primary/[0.12]',
          chipText: 'text-ios-label',
          chipActiveText: 'text-primary',
          primaryButton: 'primary',
          secondaryButton: 'neutral',
          foreground: palette.primary,
          foregroundTrack: withAlpha(palette.primary, 0.16),
        };
    }
  }, [styleId, palette]);
}

// iOS đổ bóng ở lớp ngoài; Android chỉ đổ bóng (elevation) được cho view có nền nên đặt ở lớp trong.
function shadowFor(styleId: CardStyleId): { outer: ViewStyle; inner: ViewStyle } {
  const soft = styleId === 'glass' || styleId === 'minimal';
  if (Platform.OS === 'ios') {
    return {
      outer: {
        shadowColor: '#000',
        shadowOpacity: soft ? 0.08 : 0.16,
        shadowRadius: soft ? 12 : 18,
        shadowOffset: { width: 0, height: soft ? 4 : 8 },
      },
      inner: {},
    };
  }
  return { outer: {}, inner: { elevation: soft ? 1 : 4 } };
}

const NO_SHADOW = { outer: {}, inner: {} };

export function FeatureCard({
  children,
  variant = 'rings',
  className = '',
  styleId: styleOverride,
}: {
  children: React.ReactNode;
  /** Hoa văn của kiểu Màu nhấn: vòng đồng tâm (thẻ ví) hoặc đường đồng mức (thẻ thống kê). */
  variant?: CardPatternVariant;
  /** Class cho lớp nội dung (padding…). */
  className?: string;
  /** Ép một kiểu cụ thể - chỉ dùng cho ảnh xem trước trong Tuỳ chỉnh trang chủ. */
  styleId?: CardStyleId;
}) {
  const { isDark } = useTheme();
  const savedStyle = useSettingsStore((s) => s.cardStyle);
  const styleId = styleOverride ?? savedStyle;
  const theme = useCardTheme(styleId);
  // Nền tối không cần bóng: bóng đen trên nền đen chỉ làm bẩn mép thẻ.
  const shadow = isDark ? NO_SHADOW : shadowFor(styleId);

  return (
    // Lớp ngoài giữ bóng, lớp trong cắt nền theo góc bo - một lớp không làm được cả hai.
    <View style={[{ borderRadius: 26 }, shadow.outer]}>
      <View style={shadow.inner} className="overflow-hidden rounded-[26px] bg-ios-card">
        <View pointerEvents="none" style={StyleSheet.absoluteFill}>
          {styleId === 'accent' && <AccentBackground variant={variant} />}
          {styleId === 'aurora' && <AuroraBackground />}
          {styleId === 'glass' && <GlassBackground />}
          {styleId === 'titanium' && <TitaniumBackground />}
          {styleId === 'holo' && <HoloBackground />}
          {styleId === 'minimal' && <MinimalBackground />}
        </View>
        <FeatureCardContext.Provider value={theme}>
          <View className={className}>{children}</View>
        </FeatureCardContext.Provider>
      </View>
    </View>
  );
}
