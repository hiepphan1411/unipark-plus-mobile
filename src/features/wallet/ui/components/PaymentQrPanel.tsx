import React, { useEffect, useRef, useState } from 'react';
import { Image, Linking, View } from 'react-native';
import * as Clipboard from 'expo-clipboard';
import { formatCurrency, useTranslation } from '../../../../core/config/i18n';
import { useTheme } from '../../../../core/config/theme';
import type { TopupResult } from '../../../../shared/models/user.model';
import { mediaService } from '../../../../shared/services/media.service';
import {
  BankIcon,
  Button,
  CheckIcon,
  CopyIcon,
  DownloadIcon,
  Group,
  PressableScale,
  Separator,
  showAlert,
  Text,
} from '../../../../shared/ui';
import { bankNameFromBin } from '../../libs/bank-apps';
import { BankAppSheet } from './BankAppSheet';

// ============================================================
// Khối mã VietQR dùng chung cho nạp ví, thanh toán gói và trả nợ phí gửi xe:
//  - Lưu mã QR vào thư viện ảnh (mở app ngân hàng -> quét mã từ ảnh).
//  - Mở app ngân hàng: app hỗ trợ thì điền sẵn số tài khoản, số tiền, nội dung.
//  - Thông tin chuyển khoản theo nhóm kiểu Cài đặt, mỗi dòng sao chép được (chuyển tay).
// ============================================================

export function PaymentQrPanel({ payment }: { payment: TopupResult }) {
  const { t, language } = useTranslation();
  const { palette } = useTheme();
  const [isSaving, setIsSaving] = useState(false);
  const [bankSheetOpen, setBankSheetOpen] = useState(false);

  const saveQr = async () => {
    setIsSaving(true);
    const result = await mediaService.saveDataUrlImage(
      payment.qrCode,
      `unipark-qr-${payment.referenceCode}`
    );
    setIsSaving(false);
    if (result === 'saved') {
      showAlert(t('paymentQr.savedTitle'), t('paymentQr.savedDesc'), undefined, {
        tone: 'success',
      });
    } else if (result === 'denied') {
      showAlert(t('paymentQr.deniedTitle'), t('paymentQr.deniedDesc'), [
        { text: t('common.cancel'), style: 'cancel' },
        { text: t('paymentQr.openSettings'), onPress: () => void Linking.openSettings() },
      ]);
    } else {
      showAlert(t('common.error'), t('paymentQr.saveFailed'), undefined, { tone: 'danger' });
    }
  };

  return (
    <View>
      {/* Nền trắng cố định: app ngân hàng và camera chỉ đọc chắc mã QR đen trên nền sáng */}
      <View className="items-center">
        <View className="rounded-[22px] bg-white p-4">
          <Image
            source={{ uri: payment.qrCode }}
            style={{ width: 220, height: 220 }}
            resizeMode="contain"
            accessibilityLabel={t('paymentQr.qrLabel')}
          />
        </View>
      </View>

      {/* Xếp dọc, đủ bề ngang: hai nút cạnh nhau bị cắt chữ "Mở app ngân hàng" ở cỡ hiển thị lớn.
          Mở app là thao tác chính - đang cầm chính điện thoại này thì không tự quét mã được. */}
      <View className="mt-4 gap-[10px]">
        <Button
          title={t('paymentQr.openBank')}
          size="md"
          variant="primary"
          leftIcon={<BankIcon size={18} color={palette.onPrimary} strokeWidth={1.9} />}
          onPress={() => setBankSheetOpen(true)}
        />
        <Button
          title={t('paymentQr.save')}
          size="md"
          variant="secondary"
          isLoading={isSaving}
          leftIcon={<DownloadIcon size={18} color={palette.primary} strokeWidth={2} />}
          onPress={() => void saveQr()}
        />
      </View>

      <View className="mt-4">
        <Group>
          <InfoRow label={t('paymentQr.bank')} value={bankNameFromBin(payment.bankBin)} />
          <Separator />
          <InfoRow label={t('paymentQr.accountName')} value={payment.bankAccountName} />
          <Separator />
          <InfoRow
            label={t('paymentQr.accountNumber')}
            value={payment.bankAccountNumber}
            copyValue={payment.bankAccountNumber}
          />
          <Separator />
          <InfoRow
            label={t('paymentQr.amount')}
            value={formatCurrency(payment.amount, language)}
            copyValue={String(Math.round(payment.amount))}
          />
          <Separator />
          <InfoRow
            label={t('paymentQr.content')}
            value={payment.referenceCode}
            copyValue={payment.referenceCode}
            emphasize
          />
        </Group>
        <Text className="mt-2 px-4 text-[12.5px] leading-[17px] text-ios-secondary">
          {t('paymentQr.contentHint')}
        </Text>
      </View>

      <BankAppSheet
        visible={bankSheetOpen}
        onClose={() => setBankSheetOpen(false)}
        transfer={{
          accountNumber: payment.bankAccountNumber,
          bankBin: payment.bankBin,
          amount: payment.amount,
          content: payment.referenceCode,
        }}
      />
    </View>
  );
}

/** Nhãn nhỏ phía trên, giá trị bên dưới; dòng chép được có nút sao chép bên phải. */
function InfoRow({
  label,
  value,
  copyValue,
  emphasize = false,
}: {
  label: string;
  value: string;
  copyValue?: string;
  emphasize?: boolean;
}) {
  const { t } = useTranslation();
  const { ios, palette } = useTheme();
  const [copied, setCopied] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(
    () => () => {
      if (timer.current) {
        clearTimeout(timer.current);
      }
    },
    []
  );

  const copy = async () => {
    if (!copyValue) {
      return;
    }
    await Clipboard.setStringAsync(copyValue);
    setCopied(true);
    if (timer.current) {
      clearTimeout(timer.current);
    }
    timer.current = setTimeout(() => setCopied(false), 1600);
  };

  return (
    <View className="flex-row items-center gap-3 px-4 py-[11px]">
      <View className="min-w-0 flex-1">
        <Text className="text-[12.5px] font-medium text-ios-secondary">{label}</Text>
        <Text
          selectable
          numberOfLines={2}
          className={[
            'mt-[2px] text-[16px] tracking-tight',
            emphasize ? 'font-semibold text-primary' : 'text-ios-label',
          ].join(' ')}
        >
          {value}
        </Text>
      </View>
      {!!copyValue && (
        <PressableScale
          onPress={() => void copy()}
          scaleTo={0.88}
          hitSlop={8}
          accessibilityRole="button"
          accessibilityLabel={copied ? t('paymentQr.copied') : t('paymentQr.copy', { label })}
          className="h-[34px] flex-row items-center gap-[5px] rounded-full bg-ios-fill px-3"
        >
          {copied ? (
            <CheckIcon size={15} color={ios.green} strokeWidth={2.6} />
          ) : (
            <CopyIcon size={15} color={palette.primary} strokeWidth={2} />
          )}
          <Text
            className={[
              'text-[13px] font-semibold',
              copied ? 'text-ios-green' : 'text-primary',
            ].join(' ')}
          >
            {copied ? t('paymentQr.copied') : t('paymentQr.copyShort')}
          </Text>
        </PressableScale>
      )}
    </View>
  );
}
