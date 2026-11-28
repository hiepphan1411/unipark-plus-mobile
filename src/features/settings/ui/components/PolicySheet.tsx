import React from 'react';
import { View } from 'react-native';
import { useTranslation } from '../../../../core/config/i18n';
import { Sheet, Text } from '../../../../shared/ui';

export type PolicyKind = 'terms' | 'privacy';

const SECTIONS = ['s1', 's2', 's3', 's4', 's5'] as const;

export function PolicySheet({ kind, onClose }: { kind: PolicyKind | null; onClose: () => void }) {
  const { t } = useTranslation();
  const shown = kind ?? 'terms';

  return (
    <Sheet
      visible={kind !== null}
      onClose={onClose}
      title={t(`settings.policies.${shown}.title`)}
      description={t('settings.policies.updated')}
    >
      <View className="gap-5 pb-2">
        {SECTIONS.map((section) => (
          <View key={section} className="gap-[6px]">
            <Text className="text-[16px] font-semibold text-ios-label">
              {t(`settings.policies.${shown}.${section}.title`)}
            </Text>
            <Text className="text-[15px] leading-[22px] text-ios-secondary">
              {t(`settings.policies.${shown}.${section}.body`)}
            </Text>
          </View>
        ))}
      </View>
    </Sheet>
  );
}
