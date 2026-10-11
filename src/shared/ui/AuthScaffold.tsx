import React from 'react';
import { Image, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTranslation } from '../../core/config/i18n';
import { useDisplaySizes, useTheme, withAlpha } from '../../core/config/theme';
import { useHeroImage } from '../hooks/use-hero-image';
import { GlassButton, GlassSurface } from './Glass';
import { ChevronLeftIcon } from './icons';
import { KeyboardAwareScrollView } from './keyboard';
import { LogoMark } from './Logo';
import { Appear } from './motion';
import { Text } from './Text';

// ============================================================
// Khung chung cho toàn bộ màn xác thực (đăng nhập, đăng ký, quên mật khẩu, OTP) - cùng ngôn
// ngữ với trang chủ: phần đầu là ảnh phong cảnh người dùng chọn cho chế độ sáng/tối hiện tại,
// nút/nhãn trên ảnh bằng kính, tiêu đề lớn nằm ở mép dưới ảnh nơi ảnh đã hoà vào màu nền. Nội
// dung bên dưới là các thẻ nhóm kiểu Cài đặt, đè nhẹ lên mép ảnh như thẻ ví ở trang chủ.
//
// Màn đăng nhập (showLogo) dùng ảnh cao + nhãn thương hiệu; các màn còn lại dùng ảnh thấp + nút
// quay lại và thanh tiến trình trên nền kính.
// ============================================================

/** Chiều cao phần ảnh, chưa tính safe area phía trên. */
const LOGIN_HERO_HEIGHT = 340;
const COMPACT_HERO_HEIGHT = 250;
/** Nội dung bắt đầu trước mép dưới ảnh ngần này - đúng chỗ ảnh đã hoà vào màu nền. */
const HERO_OVERLAP = 24;

export interface AuthScaffoldProps {
  /** Tiêu đề lớn, cho phép xuống dòng bằng \n. */
  heading: string;
  /** Dòng nhỏ phía trên tiêu đề (lời chào…). */
  eyebrow?: string;
  subtitle?: string;
  children: React.ReactNode;
  footer?: React.ReactNode;
  onBack?: () => void;
  /** Màn đăng nhập: ảnh cao, nhãn thương hiệu ở góc trái. */
  showLogo?: boolean;
  /** Nút kính ở góc phải phía trên (đổi ngôn ngữ…), thay cho thanh tiến trình. */
  headerRight?: React.ReactNode;
  /** Thanh tiến trình các bước (đăng ký nhiều bước). */
  progress?: { current: number; total: number; label?: string };
  /** Khối tự do nằm giữa phần đầu và nội dung (huy hiệu, thẻ giới thiệu…). */
  hero?: React.ReactNode;
}

export function AuthScaffold({
  heading,
  eyebrow,
  subtitle,
  children,
  footer,
  onBack,
  showLogo = false,
  headerRight,
  progress,
  hero,
}: AuthScaffoldProps) {
  const insets = useSafeAreaInsets();
  const { ios } = useTheme();
  const { t } = useTranslation();
  const heroHeight = insets.top + (showLogo ? LOGIN_HERO_HEIGHT : COMPACT_HERO_HEIGHT);

  const left = onBack ? (
    <GlassButton onPress={onBack} accessibilityLabel={t('common.back')}>
      <ChevronLeftIcon size={20} color={ios.label} strokeWidth={2.4} />
    </GlassButton>
  ) : showLogo ? (
    <BrandPill />
  ) : (
    <View />
  );
  const right = headerRight ?? (progress ? <GlassProgress {...progress} /> : null);

  return (
    <View className="flex-1 bg-ios-bg">
      {/* Màn phụ: tiêu đề 2 dòng chiếm gần hết ảnh nên lớp hoà màu phủ rộng hơn cho dễ đọc */}
      <HeroBackdrop height={heroHeight} fade={showLogo ? 0.62 : 0.74} />

      {/* Bàn phím che nửa dưới màn: vùng cuộn tự chừa chỗ và đưa ô đang nhập lên trên bàn phím. */}
      <KeyboardAwareScrollView
        contentContainerStyle={{ flexGrow: 1, paddingBottom: insets.bottom + 20 }}
        showsVerticalScrollIndicator={false}
      >
        {/* Phần trên ảnh: hàng nút kính, tiêu đề dồn xuống mép dưới ảnh */}
        <View
          style={{ minHeight: heroHeight - HERO_OVERLAP, paddingTop: insets.top + 6 }}
          className="px-5 pb-6"
        >
          <View className="min-h-[44px] flex-row items-center justify-between gap-3">
            {left}
            {right}
          </View>

          <View className="min-h-[16px] flex-1" />

          <Appear index={0}>
            {!!eyebrow && (
              <Text className="text-[17px] font-medium tracking-tight text-ios-label/80">
                {eyebrow}
              </Text>
            )}
            <Text
              className={[
                'font-bold tracking-tighter text-ios-label',
                showLogo ? 'text-[34px] leading-[41px]' : 'text-[30px] leading-[36px]',
                eyebrow ? 'mt-[2px]' : '',
              ].join(' ')}
            >
              {heading}
            </Text>
            {!!subtitle && (
              <Text className="mt-[6px] text-[15.5px] leading-[21px] text-ios-label/70">
                {subtitle}
              </Text>
            )}
          </Appear>
        </View>

        {/* Thẻ nội dung - cùng lề với thẻ trang chủ và nhóm của Cài đặt */}
        <View className="flex-1 px-4">
          {!!hero && <Appear index={1}>{hero}</Appear>}

          <Appear index={2} className={hero ? 'mt-5' : ''}>
            {children}
          </Appear>

          <View className="flex-1" />

          {!!footer && (
            <Appear index={3} className="mt-8 px-1">
              {footer}
            </Appear>
          )}
        </View>
      </KeyboardAwareScrollView>
    </View>
  );
}

/**
 * Ảnh phong cảnh phía sau phần đầu (ảnh trang chủ đang chọn cho chế độ sáng/tối). Hai lớp phủ
 * có chức năng: nửa trên làm dịu ảnh cho hàng nút kính, nửa dưới hoà ảnh vào màu nền để tiêu
 * đề đặt ở đó dễ đọc và thẻ nội dung đè lên không bị gờ.
 */
function HeroBackdrop({ height, fade }: { height: number; fade: number }) {
  const { ios, isDark } = useTheme();
  const hero = useHeroImage();

  return (
    <View
      pointerEvents="none"
      style={{ position: 'absolute', top: 0, left: 0, right: 0, height }}
    >
      <Image
        source={hero.image}
        resizeMode="cover"
        style={{ width: '100%', height: '100%' }}
        accessibilityIgnoresInvertColors
      />
      <LinearGradient
        colors={[withAlpha(ios.bg, isDark ? 0.4 : 0.5), withAlpha(ios.bg, 0)]}
        style={{ position: 'absolute', top: 0, left: 0, right: 0, height: '40%' }}
      />
      <LinearGradient
        colors={[withAlpha(ios.bg, 0), withAlpha(ios.bg, isDark ? 0.62 : 0.72), ios.bg]}
        locations={[0, 0.55, 1]}
        style={{
          position: 'absolute',
          bottom: 0,
          left: 0,
          right: 0,
          height: `${Math.round(fade * 100)}%`,
        }}
      />
    </View>
  );
}

/** Nhãn thương hiệu bằng kính ở góc trái màn đăng nhập. */
function BrandPill() {
  const { component } = useDisplaySizes();
  const height = Math.round(40 * component);

  return (
    <GlassSurface
      radius={height / 2}
      style={{ height }}
      contentClassName="flex-row items-center gap-[7px] pl-[5px] pr-[14px]"
    >
      <LogoMark size={height - 10} />
      <Text className="text-[16px] font-extrabold tracking-tighter text-ios-label">
        UniPark
        <Text className="text-[16px] font-extrabold text-primary">+</Text>
      </Text>
    </GlassSurface>
  );
}

/** Thanh tiến trình trên nền kính - đọc được trên mọi ảnh. */
function GlassProgress(props: { current: number; total: number; label?: string }) {
  return (
    <GlassSurface radius={16} contentClassName="px-[12px] py-[8px]">
      <StepProgress {...props} />
    </GlassSurface>
  );
}

/** Dãy vạch tiến trình + nhãn "Bước 2/4". */
export function StepProgress({
  current,
  total,
  label,
}: {
  current: number;
  total: number;
  label?: string;
}) {
  return (
    <View className="items-end">
      {!!label && (
        <Text className="mb-[6px] text-[12px] font-medium text-ios-secondary">{label}</Text>
      )}
      <View className="flex-row gap-[5px]">
        {Array.from({ length: total }).map((_, index) => (
          <View
            key={index}
            className={[
              'h-[4px] rounded-full',
              index < current ? 'w-[22px] bg-primary' : 'w-[12px] bg-ios-quaternary',
            ].join(' ')}
          />
        ))}
      </View>
    </View>
  );
}

/** Dòng chú thích ở chân màn xác thực (điều khoản, liên kết phụ). */
export function AuthFooterNote({ children }: { children: React.ReactNode }) {
  return (
    <Text className="text-center text-[12px] leading-[18px] text-ios-secondary">{children}</Text>
  );
}
