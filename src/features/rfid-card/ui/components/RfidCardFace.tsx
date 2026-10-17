import React from 'react';
import { View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import Svg, {
  Circle,
  Defs,
  Line,
  Rect,
  Stop,
  LinearGradient as SvgLinearGradient,
} from 'react-native-svg';
import { useTranslation } from '../../../../core/config/i18n';
import { THEME_PALETTES, useTheme, withAlpha } from '../../../../core/config/theme';
import type { MyRfidCard } from '../../../../shared/models/user.model';
import { LockIcon, LogoMark, NfcIcon, Text } from '../../../../shared/ui';

/** Tỉ lệ thẻ ngân hàng ISO/IEC 7810 ID-1 (85,6 x 54 mm). */
export const CARD_RATIO = 1.586;

// ============================================================
// Mặt thẻ RFID vẽ như thẻ ngân hàng: nền gradient theo theme, chip, biểu tượng không tiếp xúc,
// số thẻ che (chỉ 4 ký tự cuối), tên chủ thẻ và ngày cấp.
//
// Thẻ là vật thật nên giữ cùng một màu ở chế độ sáng lẫn tối: lấy bảng màu gốc của theme
// (THEME_PALETTES) thay vì palette đã đổi sang bản tối - Monochrome tối có màu nhấn gần trắng,
// chữ trắng trên thẻ sẽ biến mất. Thẻ đã báo mất/thu hồi chuyển sang nền xám.
// ============================================================
export function RfidCardFace({
  card,
  holderName,
  width,
}: {
  card: MyRfidCard;
  holderName: string | null;
  width: number;
}) {
  const { t } = useTranslation();
  const { palette, ios } = useTheme();
  const base = THEME_PALETTES[palette.id];
  const height = Math.round(width / CARD_RATIO);
  const isDisabled = card.status === 'LOST' || card.status === 'REVOKED';
  const ink = base.onPrimary;
  const scale = width / 340;

  const gradient: [string, string, string] = isDisabled
    ? [ios.gray, withAlpha(ios.gray, 0.86), ios.gray]
    : [base.glassBase, base.primaryDark, base.primary];

  const issued = new Date(card.issuedAt);
  const issuedLabel = `${String(issued.getMonth() + 1).padStart(2, '0')}/${String(
    issued.getFullYear()
  ).slice(-2)}`;

  return (
    <View
      style={{ width, height, borderRadius: Math.round(20 * scale) }}
      className="overflow-hidden"
      accessibilityLabel={`${t('rfidCard.cardBrand')} •••• ${card.last4}, ${t(
        `rfidCard.status.${card.status}`
      )}`}
    >
      <LinearGradient
        colors={gradient}
        start={{ x: 0, y: 1 }}
        end={{ x: 1, y: 0 }}
        style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 }}
      />
      {/* Hoa văn sóng tròn ở góc - cùng ngôn ngữ với thẻ tổng quan ở trang chủ */}
      <Svg
        pointerEvents="none"
        width="100%"
        height="100%"
        viewBox="0 0 340 214"
        preserveAspectRatio="xMidYMid slice"
        style={{ position: 'absolute', top: 0, left: 0 }}
      >
        <Circle cx={318} cy={-20} r={150} fill={ink} opacity={0.06} />
        <Circle cx={318} cy={-20} r={104} fill={ink} opacity={0.05} />
        <Circle cx={-30} cy={240} r={120} fill={base.glassDeep} opacity={isDisabled ? 0.08 : 0.32} />
      </Svg>

      <View className="flex-1 justify-between" style={{ padding: Math.round(18 * scale) }}>
        <View className="flex-row items-center justify-between">
          <View className="flex-row items-center" style={{ gap: 8 * scale }}>
            <LogoMark size={Math.round(26 * scale)} />
            <View>
              <Text style={{ color: ink, fontSize: 15 * scale }} className="font-bold tracking-tight">
                UniPark+
              </Text>
              <Text style={{ color: withAlpha(ink, 0.72), fontSize: 11 * scale }}>
                {t('rfidCard.cardBrand')}
              </Text>
            </View>
          </View>
          {/* Thẻ đã vô hiệu: nhãn trạng thái thay chỗ biểu tượng không tiếp xúc */}
          {isDisabled ? (
            <View
              style={{ backgroundColor: withAlpha(base.glassDeep, 0.42) }}
              className="rounded-full px-[10px] py-[4px]"
            >
              <Text style={{ color: ink }} className="text-[12px] font-semibold">
                {t(`rfidCard.status.${card.status}`)}
              </Text>
            </View>
          ) : (
            <NfcIcon size={Math.round(26 * scale)} color={withAlpha(ink, 0.9)} strokeWidth={2} />
          )}
        </View>

        <CardChip size={Math.round(42 * scale)} accent={base.primaryLight} line={base.glassDeep} />

        <View>
          <Text
            style={{ color: ink, fontSize: 19 * scale, letterSpacing: 2.2 * scale }}
            className="font-semibold"
            numberOfLines={1}
          >
            {`••••  ••••  ••••  ${card.last4}`}
          </Text>
          <View className="mt-[10px] flex-row items-end justify-between">
            <View className="min-w-0 flex-1 pr-3">
              <Text style={{ color: withAlpha(ink, 0.7), fontSize: 10.5 * scale }}>
                {t('rfidCard.holderLabel')}
              </Text>
              <Text
                numberOfLines={1}
                style={{ color: ink, fontSize: 14 * scale }}
                className="mt-[1px] font-semibold"
              >
                {(holderName?.trim() || t('rfidCard.noHolder')).toUpperCase()}
              </Text>
            </View>
            <View className="items-end">
              <Text style={{ color: withAlpha(ink, 0.7), fontSize: 10.5 * scale }}>
                {t('rfidCard.issuedLabel')}
              </Text>
              <Text style={{ color: ink, fontSize: 14 * scale }} className="mt-[1px] font-semibold">
                {issuedLabel}
              </Text>
            </View>
          </View>
        </View>
      </View>

      {card.status === 'LOCKED' && <LockedOverlay ink={ink} deep={base.glassDeep} />}
    </View>
  );
}

/** Khoá tạm: phủ tối + ổ khoá giữa thẻ, nhìn là biết thẻ đang không quẹt được. */
function LockedOverlay({ ink, deep }: { ink: string; deep: string }) {
  const { t } = useTranslation();

  return (
    <View
      style={{
        position: 'absolute',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        backgroundColor: withAlpha(deep, 0.55),
      }}
      className="items-center justify-center"
    >
      <View
        style={{ backgroundColor: withAlpha(ink, 0.16) }}
        className="h-[52px] w-[52px] items-center justify-center rounded-full"
      >
        <LockIcon size={24} color={ink} strokeWidth={2} />
      </View>
      <Text style={{ color: ink }} className="mt-2 text-[15px] font-semibold">
        {t('rfidCard.status.LOCKED')}
      </Text>
    </View>
  );
}

/** Chip tiếp xúc vẽ bằng SVG, ánh kim theo màu sáng của theme. */
function CardChip({ size, accent, line }: { size: number; accent: string; line: string }) {
  const { palette } = useTheme();
  // Mọi thẻ cùng theme dùng chung một gradient nên trùng id trên web cũng không sai màu
  const id = `rfid-chip-${palette.id}`;
  const height = Math.round(size * 0.76);

  return (
    <Svg width={size} height={height} viewBox="0 0 42 32">
      <Defs>
        <SvgLinearGradient id={id} x1="0" y1="0" x2="1" y2="1">
          <Stop offset="0" stopColor={accent} stopOpacity={0.95} />
          <Stop offset="0.55" stopColor={accent} stopOpacity={0.6} />
          <Stop offset="1" stopColor={accent} stopOpacity={0.85} />
        </SvgLinearGradient>
      </Defs>
      <Rect x={0.5} y={0.5} width={41} height={31} rx={6} fill={`url(#${id})`} />
      <Rect x={13} y={8} width={16} height={16} rx={3} fill="none" stroke={line} strokeOpacity={0.35} />
      <Line x1={0.5} y1={11} x2={13} y2={11} stroke={line} strokeOpacity={0.35} />
      <Line x1={0.5} y1={21} x2={13} y2={21} stroke={line} strokeOpacity={0.35} />
      <Line x1={29} y1={11} x2={41.5} y2={11} stroke={line} strokeOpacity={0.35} />
      <Line x1={29} y1={21} x2={41.5} y2={21} stroke={line} strokeOpacity={0.35} />
      <Line x1={21} y1={0.5} x2={21} y2={8} stroke={line} strokeOpacity={0.35} />
      <Line x1={21} y1={24} x2={21} y2={31.5} stroke={line} strokeOpacity={0.35} />
    </Svg>
  );
}
