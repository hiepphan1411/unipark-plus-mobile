import React, { useEffect, useState } from 'react';
import { View } from 'react-native';
import { formatShortDate, useTranslation } from '../../../../core/config/i18n';
import { useTheme } from '../../../../core/config/theme';
import type { RfidCardBatch } from '../../../../shared/models/user.model';
import { Button, CheckCircleIcon, OptionCard, Sheet, Text, TextField } from '../../../../shared/ui';

// ============================================================
// Bảng đăng ký thẻ: chọn một đợt đang mở (mặc định đợt được chạm từ danh sách), ghi chú tuỳ chọn.
// ============================================================
export function RegisterCardSheet({
  visible,
  batches,
  initialBatchId,
  isReplacement,
  isSubmitting,
  error,
  onClose,
  onSubmit,
}: {
  visible: boolean;
  batches: RfidCardBatch[];
  initialBatchId: string | null;
  isReplacement: boolean;
  isSubmitting: boolean;
  error: string;
  onClose: () => void;
  onSubmit: (batchId: string, note: string) => void;
}) {
  const { t, language } = useTranslation();
  const { palette, ios } = useTheme();
  const openBatches = batches.filter((batch) => batch.status === 'OPEN');
  const [batchId, setBatchId] = useState<string | null>(null);
  const [note, setNote] = useState('');

  useEffect(() => {
    if (!visible) return;
    setBatchId(initialBatchId ?? openBatches[0]?.id ?? null);
    setNote('');
    // Chỉ đặt lại khi mở bảng, không phải mỗi lần danh sách đợt tải lại
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visible]);

  return (
    <Sheet
      visible={visible}
      onClose={onClose}
      title={t(isReplacement ? 'rfidCard.register.replacementTitle' : 'rfidCard.register.title')}
      description={t('rfidCard.register.desc')}
      footer={
        <Button
          title={t('rfidCard.register.submit')}
          isLoading={isSubmitting}
          disabled={!batchId}
          onPress={() => batchId && onSubmit(batchId, note)}
        />
      }
    >
      {openBatches.length === 0 ? (
        <Text className="px-1 text-[15px] leading-[21px] text-ios-secondary">
          {t('rfidCard.register.noOpenBatch')}
        </Text>
      ) : (
        <View className="gap-3">
          <Text className="px-1 text-[13px] text-ios-secondary">{t('rfidCard.register.batchLabel')}</Text>
          {openBatches.map((batch) => {
            const selected = batch.id === batchId;
            return (
              <OptionCard
                key={batch.id}
                title={batch.name}
                subtitle={t('rfidCard.batches.window', {
                  start: formatShortDate(new Date(batch.registrationStartAt), language),
                  end: formatShortDate(new Date(batch.registrationEndAt), language),
                })}
                caption={
                  batch.remaining === null
                    ? t('rfidCard.batches.unlimited')
                    : t('rfidCard.batches.remaining', { count: batch.remaining })
                }
                selected={selected}
                trailing={
                  selected ? (
                    <CheckCircleIcon size={22} color={palette.primary} />
                  ) : (
                    <View
                      style={{ borderColor: ios.tertiary }}
                      className="h-[22px] w-[22px] rounded-full border-2"
                    />
                  )
                }
                onPress={() => setBatchId(batch.id)}
              />
            );
          })}

          <View className="mt-2">
            <TextField
              label={t('rfidCard.register.noteLabel')}
              value={note}
              onChangeText={setNote}
              placeholder={t('rfidCard.register.notePlaceholder')}
              maxLength={300}
              multiline
              numberOfLines={3}
              style={{ minHeight: 72, textAlignVertical: 'top' }}
              error={error}
            />
          </View>
        </View>
      )}
    </Sheet>
  );
}
