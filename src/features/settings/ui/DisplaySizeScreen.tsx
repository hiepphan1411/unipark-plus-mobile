import React from 'react';
import { ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { formatCurrency, useTranslation } from '../../../core/config/i18n';
import type { DisplaySizePreset, DisplaySizes } from '../../../core/config/display-size';
import {
  DEFAULT_DISPLAY_SIZE,
  DISPLAY_SCALE_RANGE,
  DISPLAY_SIZE_OPTIONS,
} from '../../../core/config/display-size';
import { useDisplaySizes, useSettingsStore } from '../../../core/config/theme';
import type { RootStackScreenProps } from '../../../core/navigation/navigation.types';
import {
  Appear,
  Button,
  Group,
  GroupTitle,
  ListRow,
  NavigationHeader,
  ScreenContainer,
  Segmented,
  StepSlider,
  Text,
  TextButton,
} from '../../../shared/ui';

// ============================================================
// Cỡ hiển thị: Nhỏ / Vừa / Lớn hoặc Tuỳ chỉnh riêng chữ tiêu đề, chữ nội dung và độ cao thành
// phần. Áp dụng ngay cho toàn app (cả chính màn này), khối xem trước ở đầu màn gom đủ các loại
// thành phần để thấy kết quả mà không phải rời màn.
// ============================================================

const SCALE_KEYS: (keyof DisplaySizes)[] = ['title', 'body', 'component'];

/** Số dư minh hoạ trong khối xem trước - chỉ để thấy cỡ chữ, không phải dữ liệu thật. */
const SAMPLE_AMOUNT = 50000;

export function DisplaySizeScreen({ navigation }: RootStackScreenProps<'DisplaySize'>) {
  const { t, language } = useTranslation();
  const insets = useSafeAreaInsets();
  const preset = useSettingsStore((s) => s.displaySize);
  const custom = useSettingsStore((s) => s.customSizes);
  const setDisplaySize = useSettingsStore((s) => s.setDisplaySize);
  const setCustomSize = useSettingsStore((s) => s.setCustomSize);
  const sizes = useDisplaySizes();

  const percent = (value: number) => `${Math.round(value * 100)}%`;

  return (
    <ScreenContainer>
      <NavigationHeader title={t('displaySize.title')} onBack={() => navigation.goBack()} />

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ padding: 16, paddingBottom: insets.bottom + 40 }}
      >
        {/* Xem trước: tiêu đề, đoạn nội dung, một dòng danh sách và một nút */}
        <Appear index={0}>
          <Group>
            <View className="px-5 pb-5 pt-5">
              <Text className="text-[13px] font-medium text-ios-secondary">
                {t('displaySize.preview')}
              </Text>
              <Text className="mt-2 text-[28px] font-bold leading-[34px] tracking-tighter text-ios-label">
                {t('displaySize.sample.heading')}
              </Text>
              <Text className="mt-[6px] text-[15px] leading-[21px] text-ios-secondary">
                {t('displaySize.sample.body')}
              </Text>
            </View>
            <View className="h-[0.5px] bg-ios-separator" />
            <ListRow
              title={t('displaySize.sample.rowTitle')}
              subtitle={t('displaySize.sample.rowSubtitle')}
              value={formatCurrency(SAMPLE_AMOUNT, language)}
              showChevron={false}
              last
            />
            <View className="px-5 pb-5 pt-1">
              <Button title={t('home.wallet.topUp')} size="md" />
            </View>
          </Group>
        </Appear>

        <Appear index={1}>
          <GroupTitle>{t('displaySize.levelTitle')}</GroupTitle>
          <Segmented<DisplaySizePreset>
            options={DISPLAY_SIZE_OPTIONS.map((option) => ({
              value: option,
              label: t(`displaySize.presets.${option}`),
            }))}
            value={preset}
            onChange={setDisplaySize}
          />

          {preset === 'custom' && (
            <View className="mt-4">
              <Group>
                {SCALE_KEYS.map((key, index) => (
                  <View
                    key={key}
                    className={[
                      'px-4 py-[14px]',
                      index < SCALE_KEYS.length - 1 ? 'border-b-[0.5px] border-ios-separator' : '',
                    ].join(' ')}
                  >
                    <View className="mb-[10px] flex-row items-center justify-between">
                      <Text className="text-[16px] font-medium tracking-tight text-ios-label">
                        {t(`displaySize.scales.${key}`)}
                      </Text>
                      <Text className="text-[15px] font-semibold text-primary">
                        {percent(custom[key])}
                      </Text>
                    </View>
                    <StepSlider
                      value={custom[key]}
                      min={DISPLAY_SCALE_RANGE.min}
                      max={DISPLAY_SCALE_RANGE.max}
                      step={DISPLAY_SCALE_RANGE.step}
                      onChange={(value) => setCustomSize(key, value)}
                      accessibilityLabel={t(`displaySize.scales.${key}`)}
                      formatValue={percent}
                    />
                  </View>
                ))}
              </Group>
            </View>
          )}

          <Text className="mx-4 mt-3 text-[13px] leading-[18px] text-ios-secondary">
            {preset === 'custom'
              ? t('displaySize.customHint', {
                  title: percent(sizes.title),
                  body: percent(sizes.body),
                  component: percent(sizes.component),
                })
              : t('displaySize.hint')}
          </Text>
        </Appear>

        {preset !== DEFAULT_DISPLAY_SIZE && (
          <View className="mt-6 items-center">
            <TextButton
              title={t('displaySize.reset')}
              tone="muted"
              onPress={() => setDisplaySize(DEFAULT_DISPLAY_SIZE)}
            />
          </View>
        )}
      </ScrollView>
    </ScreenContainer>
  );
}
