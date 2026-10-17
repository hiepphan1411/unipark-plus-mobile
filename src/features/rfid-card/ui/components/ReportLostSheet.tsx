import React, { useEffect, useState } from 'react';
import { View } from 'react-native';
import { useTranslation } from '../../../../core/config/i18n';
import type { MyRfidCard } from '../../../../shared/models/user.model';
import { Button, Sheet, showAlert, Text, TextField } from '../../../../shared/ui';

// ============================================================
// Báo mất thẻ: nói rõ hậu quả (vô hiệu vĩnh viễn), cho ghi chú nơi mất, xác nhận lần nữa vì
// thao tác không hoàn tác được.
// ============================================================
export function ReportLostSheet({
  card,
  isSubmitting,
  error,
  onClose,
  onSubmit,
}: {
  card: MyRfidCard | null;
  isSubmitting: boolean;
  error: string;
  onClose: () => void;
  onSubmit: (card: MyRfidCard, note: string) => void;
}) {
  const { t } = useTranslation();
  const [note, setNote] = useState('');

  useEffect(() => {
    if (card) setNote('');
  }, [card]);

  const confirm = () => {
    if (!card) return;
    showAlert(t('rfidCard.lost.confirmTitle'), t('rfidCard.lost.confirmDesc'), [
      { text: t('common.cancel'), style: 'cancel' },
      {
        text: t('rfidCard.lost.submit'),
        style: 'destructive',
        onPress: () => onSubmit(card, note),
      },
    ]);
  };

  return (
    <Sheet
      visible={card !== null}
      onClose={onClose}
      title={t('rfidCard.lost.title')}
      footer={
        <Button
          title={t('rfidCard.lost.submit')}
          variant="destructive"
          isLoading={isSubmitting}
          onPress={confirm}
        />
      }
    >
      {card && (
        <View className="gap-4">
          <Text className="px-1 text-[15px] leading-[21px] text-ios-secondary">
            {t('rfidCard.lost.desc', { last4: card.last4 })}
          </Text>
          <TextField
            label={t('rfidCard.lost.noteLabel')}
            value={note}
            onChangeText={setNote}
            placeholder={t('rfidCard.lost.notePlaceholder')}
            maxLength={300}
            multiline
            numberOfLines={3}
            style={{ minHeight: 72, textAlignVertical: 'top' }}
            error={error}
          />
        </View>
      )}
    </Sheet>
  );
}
