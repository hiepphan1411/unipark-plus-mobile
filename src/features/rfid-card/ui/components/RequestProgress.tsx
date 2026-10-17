import React from 'react';
import { View } from 'react-native';
import { formatShortDate, useTranslation } from '../../../../core/config/i18n';
import { useTheme } from '../../../../core/config/theme';
import type { MyRfidCardRequest } from '../../../../shared/models/user.model';
import { Badge, CheckIcon, Group, Separator, Text, TextButton } from '../../../../shared/ui';

const STEPS = ['submitted', 'approved', 'issued'] as const;

// ============================================================
// Yêu cầu cấp thẻ đang xử lý: thanh 3 bước (Đã đăng ký → Đã duyệt → Nhận thẻ) như theo dõi
// đơn hàng, kèm đợt, nơi nhận thẻ khi đã duyệt và nút huỷ khi còn chờ duyệt.
// ============================================================
export function RequestProgress({
  request,
  onCancel,
}: {
  request: MyRfidCardRequest;
  onCancel: () => void;
}) {
  const { t, language } = useTranslation();
  const { palette } = useTheme();
  // Bước đã xong: đăng ký luôn xong; duyệt xong khi APPROVED; nhận thẻ chỉ xong khi ISSUED
  const doneCount = request.status === 'APPROVED' ? 2 : 1;

  return (
    <Group>
      <View className="flex-row items-center gap-3 px-4 pt-[14px]">
        <Text className="min-w-0 flex-1 text-[17px] font-semibold tracking-tight text-ios-label">
          {t(`rfidCard.request.type.${request.type}`)}
        </Text>
        <Badge
          label={t(`rfidCard.request.status.${request.status}`)}
          tone={request.status === 'APPROVED' ? 'info' : 'warning'}
        />
      </View>

      <View className="flex-row px-4 pb-1 pt-4">
        {STEPS.map((step, index) => {
          const done = index < doneCount;
          const current = index === doneCount;
          return (
            <View key={step} className="flex-1 items-center">
              <View className="w-full flex-row items-center">
                <View
                  className={[
                    'h-[3px] flex-1 rounded-full',
                    index === 0 ? 'bg-transparent' : done || current ? 'bg-primary' : 'bg-ios-fill',
                  ].join(' ')}
                />
                <View
                  className={[
                    'h-[26px] w-[26px] items-center justify-center rounded-full',
                    done ? 'bg-primary' : current ? 'border-2 border-primary bg-ios-card' : 'bg-ios-fill',
                  ].join(' ')}
                >
                  {done ? (
                    <CheckIcon size={14} color={palette.onPrimary} strokeWidth={3} />
                  ) : (
                    <Text
                      className={[
                        'text-[12px] font-bold',
                        current ? 'text-primary' : 'text-ios-secondary',
                      ].join(' ')}
                    >
                      {index + 1}
                    </Text>
                  )}
                </View>
                <View
                  className={[
                    'h-[3px] flex-1 rounded-full',
                    index === STEPS.length - 1 ? 'bg-transparent' : done ? 'bg-primary' : 'bg-ios-fill',
                  ].join(' ')}
                />
              </View>
              <Text
                numberOfLines={1}
                className={[
                  'mt-[6px] text-[12.5px]',
                  done || current ? 'font-semibold text-ios-label' : 'text-ios-secondary',
                ].join(' ')}
              >
                {t(`rfidCard.request.steps.${step}`)}
              </Text>
            </View>
          );
        })}
      </View>

      <Text className="px-4 pb-3 pt-3 text-[13.5px] leading-[19px] text-ios-secondary">
        {t(request.status === 'APPROVED' ? 'rfidCard.request.approvedHint' : 'rfidCard.request.pendingHint')}
      </Text>

      <Separator />
      <DetailRow label={t('rfidCard.request.batch')} value={request.batch.name} />
      <Separator />
      <DetailRow
        label={t('rfidCard.request.submittedAt')}
        value={formatShortDate(new Date(request.createdAt), language)}
      />
      {request.status === 'APPROVED' && !!request.batch.pickupInfo && (
        <>
          <Separator />
          <DetailRow label={t('rfidCard.request.pickup')} value={request.batch.pickupInfo} emphasize />
        </>
      )}
      {!!request.note && (
        <>
          <Separator />
          <DetailRow label={t('rfidCard.request.note')} value={request.note} />
        </>
      )}

      {request.status === 'PENDING' && (
        <>
          <Separator />
          <View className="items-center py-[6px]">
            <TextButton title={t('rfidCard.request.cancel')} tone="danger" onPress={onCancel} />
          </View>
        </>
      )}
    </Group>
  );
}

function DetailRow({ label, value, emphasize = false }: { label: string; value: string; emphasize?: boolean }) {
  return (
    <View className="px-4 py-[11px]">
      <Text className="text-[13px] text-ios-secondary">{label}</Text>
      <Text
        selectable
        className={['mt-[2px] text-[16px]', emphasize ? 'font-semibold text-ios-label' : 'text-ios-label'].join(' ')}
      >
        {value}
      </Text>
    </View>
  );
}
