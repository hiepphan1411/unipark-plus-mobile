import React, { useState } from 'react';
import { Image, ScrollView, View, useWindowDimensions } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { formatCurrency, greetingKey, useTranslation } from '../../../core/config/i18n';
import {
  CARD_STYLE_IDS,
  CUSTOM_HERO,
  DEFAULT_CARD_STYLE,
  DEFAULT_HERO,
  HERO_PRESET_IDS,
} from '../../../core/config/home-appearance';
import type { CardStyleId, HeroChoice } from '../../../core/config/home-appearance';
import type { ColorScheme } from '../../../core/config/theme';
import { IOS_COLOR_SETS, useSettingsStore, useTheme, withAlpha } from '../../../core/config/theme';
import type { RootStackScreenProps } from '../../../core/navigation/navigation.types';
import { HERO_IMAGES } from '../../../shared/constants/images';
import { useHeroImage } from '../../../shared/hooks/use-hero-image';
import { removeLocalImage, saveLocalImage } from '../../../shared/services/local-image.service';
import { useAuthStore } from '../../../shared/store/auth.store';
import { useLoadingStore } from '../../../shared/store/loading.store';
import {
  Appear,
  buttonVariantClasses,
  CheckIcon,
  FeatureCard,
  GroupTitle,
  NavigationHeader,
  PlusIcon,
  PressableScale,
  ScreenContainer,
  Segmented,
  showAlert,
  Text,
  TextButton,
  useFeatureCardTheme,
} from '../../../shared/ui';

// ============================================================
// Tuỳ chỉnh trang chủ: ảnh nền phần đầu (mỗi chế độ sáng/tối một lựa chọn riêng, hoặc ảnh tự
// tải lên) và kiểu thẻ tổng quan. Khung xem trước ở đầu màn đổi ngay theo lựa chọn nên người
// dùng thấy kết quả trước khi quay lại trang chủ. Mọi lựa chọn lưu ngay khi chạm.
// ============================================================

const GRID_GAP = 10;
/** Số dư minh hoạ trong ảnh xem trước - chỉ để thấy cỡ chữ, không phải dữ liệu thật. */
const PREVIEW_BALANCE = 150000;
const WALLPAPER_FOLDER = 'wallpapers';

export function HomeCustomizeScreen({ navigation }: RootStackScreenProps<'HomeCustomize'>) {
  const { t } = useTranslation();
  const { scheme: currentScheme } = useTheme();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();

  const hero = useSettingsStore((s) => s.hero);
  const heroCustom = useSettingsStore((s) => s.heroCustom);
  const cardStyle = useSettingsStore((s) => s.cardStyle);
  const setHero = useSettingsStore((s) => s.setHero);
  const setHeroCustom = useSettingsStore((s) => s.setHeroCustom);
  const setCardStyle = useSettingsStore((s) => s.setCardStyle);

  // Mặc định mở đúng bộ ảnh của chế độ đang bật.
  const [scheme, setScheme] = useState<ColorScheme>(currentScheme);

  const contentWidth = width - 32;
  const heroTile = (contentWidth - GRID_GAP * 2) / 3;
  const cardTile = (contentWidth - GRID_GAP) / 2;

  const uploadHero = async () => {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      aspect: [3, 4],
      quality: 0.85,
    });
    if (result.canceled || !result.assets[0]) {
      return;
    }
    const sourceUri = result.assets[0].uri;
    try {
      const saved = await useLoadingStore
        .getState()
        .withLoading(
          () => saveLocalImage(WALLPAPER_FOLDER, `hero-${scheme}`, sourceUri),
          t('customize.saving')
        );
      const previous = heroCustom[scheme];
      setHeroCustom(scheme, saved);
      if (previous && previous !== saved) {
        removeLocalImage(previous);
      }
    } catch {
      showAlert(t('common.error'), t('customize.saveError'), undefined, { tone: 'danger' });
    }
  };

  const removeCustomHero = () => {
    const previous = heroCustom[scheme];
    setHeroCustom(scheme, null);
    if (previous) {
      removeLocalImage(previous);
    }
  };

  const resetAll = () => {
    setHero('light', DEFAULT_HERO.light);
    setHero('dark', DEFAULT_HERO.dark);
    setCardStyle(DEFAULT_CARD_STYLE);
  };

  const customUri = heroCustom[scheme];
  const isDefault =
    hero.light === DEFAULT_HERO.light &&
    hero.dark === DEFAULT_HERO.dark &&
    cardStyle === DEFAULT_CARD_STYLE;

  return (
    <ScreenContainer>
      <NavigationHeader title={t('customize.title')} onBack={() => navigation.goBack()} />

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ padding: 16, paddingBottom: insets.bottom + 40 }}
      >
        <Appear index={0}>
          <HomePreview scheme={scheme} />
        </Appear>

        {/* Ảnh nền */}
        <Appear index={1}>
          <GroupTitle>{t('customize.heroTitle')}</GroupTitle>
          <Segmented
            options={[
              { value: 'light', label: t('customize.light') },
              { value: 'dark', label: t('customize.dark') },
            ]}
            value={scheme}
            onChange={setScheme}
          />

          <View style={{ gap: GRID_GAP }} className="mt-4 flex-row flex-wrap">
            {HERO_PRESET_IDS[scheme].map((id) => (
              <HeroTile
                key={id}
                width={heroTile}
                source={HERO_IMAGES[id].thumb}
                label={t(`customize.heroes.${id}`)}
                selected={hero[scheme] === id}
                onPress={() => setHero(scheme, id as HeroChoice)}
              />
            ))}
            {customUri ? (
              <HeroTile
                width={heroTile}
                source={{ uri: customUri }}
                label={t('customize.custom')}
                selected={hero[scheme] === CUSTOM_HERO}
                onPress={() => setHero(scheme, CUSTOM_HERO)}
              />
            ) : (
              <UploadTile width={heroTile} onPress={() => void uploadHero()} />
            )}
          </View>

          {!!customUri && (
            <View className="mt-2 flex-row justify-between px-1">
              <TextButton title={t('customize.changeCustom')} onPress={() => void uploadHero()} />
              <TextButton
                title={t('customize.removeCustom')}
                tone="danger"
                onPress={removeCustomHero}
              />
            </View>
          )}
          <Text className="mx-4 mt-2 text-[13px] leading-[18px] text-ios-secondary">
            {t('customize.heroHint')}
          </Text>
        </Appear>

        {/* Kiểu thẻ tổng quan */}
        <Appear index={2}>
          <GroupTitle>{t('customize.cardTitle')}</GroupTitle>
          <View style={{ gap: GRID_GAP }} className="flex-row flex-wrap">
            {CARD_STYLE_IDS.map((id) => (
              <CardStyleTile
                key={id}
                id={id}
                width={cardTile}
                selected={cardStyle === id}
                onPress={() => setCardStyle(id)}
              />
            ))}
          </View>
          <Text className="mx-4 mt-3 text-[13px] leading-[18px] text-ios-secondary">
            {t('customize.cardHint')}
          </Text>
        </Appear>

        {!isDefault && (
          <View className="mt-6 items-center">
            <TextButton title={t('customize.reset')} tone="muted" onPress={resetAll} />
          </View>
        )}
      </ScrollView>
    </ScreenContainer>
  );
}

/**
 * Trang chủ thu nhỏ: ảnh nền của chế độ đang xem, lời chào và thẻ ví theo kiểu đang chọn.
 * Màu nền/chữ lấy theo chế độ của bộ ảnh đang xem (không theo chế độ đang bật) để thấy đúng
 * ảnh đêm trên nền đen, ảnh ngày trên nền sáng.
 */
function HomePreview({ scheme }: { scheme: ColorScheme }) {
  const { t } = useTranslation();
  const user = useAuthStore((s) => s.user);
  const heroImage = useHeroImage(scheme);
  const colors = IOS_COLOR_SETS[scheme];

  return (
    <View
      style={{ backgroundColor: colors.bg }}
      className="h-[300px] overflow-hidden rounded-[28px]"
    >
      <Image
        source={heroImage.image}
        resizeMode="cover"
        style={{ position: 'absolute', top: 0, left: 0, right: 0, height: 220 }}
        accessibilityIgnoresInvertColors
      />
      <LinearGradient
        colors={[withAlpha(colors.bg, scheme === 'dark' ? 0.35 : 0.55), withAlpha(colors.bg, 0)]}
        style={{ position: 'absolute', top: 0, left: 0, right: 0, height: 110 }}
      />
      <LinearGradient
        colors={[withAlpha(colors.bg, 0), colors.bg]}
        style={{ position: 'absolute', top: 130, left: 0, right: 0, height: 90 }}
      />

      <View className="px-5 pt-5">
        <Text style={{ color: colors.label, opacity: 0.8 }} className="text-[14px] font-medium">
          {t('home.hero.greeting', { greeting: t(greetingKey()) })}
        </Text>
        <Text
          numberOfLines={1}
          style={{ color: colors.label }}
          className="mt-[2px] text-[26px] font-bold tracking-tighter"
        >
          {user?.fullName || t('roles.student')}
        </Text>
      </View>

      <View className="absolute bottom-4 left-4 right-4">
        <FeatureCard className="p-4">
          <MiniWalletContent />
        </FeatureCard>
      </View>
    </View>
  );
}

/** Thẻ ví thu nhỏ trong ảnh xem trước - nút chỉ là hình, không bấm được. */
function MiniWalletContent({ compact = false }: { compact?: boolean }) {
  const { t, language } = useTranslation();
  const card = useFeatureCardTheme();
  if (!card) {
    return null;
  }
  const primary = buttonVariantClasses(card.primaryButton);
  const secondary = buttonVariantClasses(card.secondaryButton);

  return (
    <View>
      <Text numberOfLines={1} className={[compact ? 'text-[10.5px]' : 'text-[13px]', card.muted].join(' ')}>
        {t('home.wallet.label')}
      </Text>
      <Text
        numberOfLines={1}
        className={[
          'font-bold tracking-tighter',
          compact ? 'mt-[1px] text-[19px]' : 'mt-[2px] text-[28px]',
          card.highlight,
        ].join(' ')}
      >
        {formatCurrency(PREVIEW_BALANCE, language)}
      </Text>
      <View className={['flex-row', compact ? 'mt-2 gap-[5px]' : 'mt-3 gap-2'].join(' ')}>
        <View
          className={[
            'flex-1 items-center justify-center rounded-full',
            compact ? 'h-[20px]' : 'h-[32px]',
            primary.container,
          ].join(' ')}
        >
          <Text
            numberOfLines={1}
            className={[compact ? 'text-[9.5px]' : 'text-[13px]', 'font-semibold', primary.text].join(' ')}
          >
            {t('home.wallet.topUp')}
          </Text>
        </View>
        <View
          className={[
            'flex-1 items-center justify-center rounded-full',
            compact ? 'h-[20px]' : 'h-[32px]',
            secondary.container,
          ].join(' ')}
        >
          <Text
            numberOfLines={1}
            className={[compact ? 'text-[9.5px]' : 'text-[13px]', 'font-semibold', secondary.text].join(' ')}
          >
            {t('home.wallet.buyPackage')}
          </Text>
        </View>
      </View>
    </View>
  );
}

/** Ô chọn ảnh nền: ảnh thu nhỏ, viền màu nhấn + dấu tích khi đang chọn, tên ảnh bên dưới. */
function HeroTile({
  width,
  source,
  label,
  selected,
  onPress,
}: {
  width: number;
  source: React.ComponentProps<typeof Image>['source'];
  label: string;
  selected: boolean;
  onPress: () => void;
}) {
  const { palette } = useTheme();

  return (
    <PressableScale
      onPress={onPress}
      scaleTo={0.95}
      accessibilityRole="radio"
      accessibilityLabel={label}
      accessibilityState={{ selected }}
      style={{ width }}
    >
      <View
        style={{ height: width * 1.3 }}
        className={[
          'overflow-hidden rounded-[18px] border-[3px]',
          selected ? 'border-primary' : 'border-transparent',
        ].join(' ')}
      >
        <Image
          source={source}
          resizeMode="cover"
          resizeMethod="resize"
          style={{ width: '100%', height: '100%', borderRadius: 14 }}
          accessibilityIgnoresInvertColors
        />
        {selected && (
          <View className="absolute right-[6px] top-[6px] h-[22px] w-[22px] items-center justify-center rounded-full bg-primary">
            <CheckIcon size={12} color={palette.onPrimary} strokeWidth={3} />
          </View>
        )}
      </View>
      <Text
        numberOfLines={1}
        className={[
          'mt-[6px] text-center text-[12.5px]',
          selected ? 'font-semibold text-ios-label' : 'text-ios-secondary',
        ].join(' ')}
      >
        {label}
      </Text>
    </PressableScale>
  );
}

/** Ô tải ảnh lên khi chưa có ảnh riêng: khung viền nét đứt kèm dấu cộng. */
function UploadTile({ width, onPress }: { width: number; onPress: () => void }) {
  const { t } = useTranslation();
  const { palette } = useTheme();

  return (
    <PressableScale
      onPress={onPress}
      scaleTo={0.95}
      accessibilityRole="button"
      accessibilityLabel={t('customize.upload')}
      style={{ width }}
    >
      <View
        style={{ height: width * 1.3 }}
        className="items-center justify-center gap-2 rounded-[18px] border-[1.5px] border-dashed border-primary/50 bg-primary/[0.06]"
      >
        <View className="h-[36px] w-[36px] items-center justify-center rounded-full bg-primary">
          <PlusIcon size={18} color={palette.onPrimary} strokeWidth={2.6} />
        </View>
        <Text className="px-2 text-center text-[12.5px] font-semibold text-primary">
          {t('customize.upload')}
        </Text>
      </View>
      <Text numberOfLines={1} className="mt-[6px] text-center text-[12.5px] text-ios-secondary">
        {t('customize.custom')}
      </Text>
    </PressableScale>
  );
}

/** Ô chọn kiểu thẻ: thẻ ví thu nhỏ vẽ đúng kiểu đó, tên kiểu bên dưới. */
function CardStyleTile({
  id,
  width,
  selected,
  onPress,
}: {
  id: CardStyleId;
  width: number;
  selected: boolean;
  onPress: () => void;
}) {
  const { t } = useTranslation();
  const { palette } = useTheme();

  return (
    <PressableScale
      onPress={onPress}
      scaleTo={0.96}
      accessibilityRole="radio"
      accessibilityLabel={t(`customize.cards.${id}`)}
      accessibilityState={{ selected }}
      style={{ width }}
    >
      <View
        className={[
          'rounded-[30px] border-[3px] p-[3px]',
          selected ? 'border-primary' : 'border-transparent',
        ].join(' ')}
      >
        <FeatureCard styleId={id} className="p-3">
          <MiniWalletContent compact />
        </FeatureCard>
      </View>
      <View className="mt-[6px] flex-row items-center justify-center gap-[6px]">
        {selected && (
          <View className="h-[16px] w-[16px] items-center justify-center rounded-full bg-primary">
            <CheckIcon size={9} color={palette.onPrimary} strokeWidth={3.2} />
          </View>
        )}
        <Text
          className={[
            'text-[13.5px]',
            selected ? 'font-semibold text-ios-label' : 'text-ios-secondary',
          ].join(' ')}
        >
          {t(`customize.cards.${id}`)}
        </Text>
      </View>
    </PressableScale>
  );
}
