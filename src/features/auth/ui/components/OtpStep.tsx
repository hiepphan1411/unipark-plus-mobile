import React, { useEffect, useRef, useState } from 'react';
import { Text, View } from 'react-native';
import { useTranslation } from '../../../../core/config/i18n';
import {
  AuthScaffold,
  Button,
  OTP_LENGTH,
  OtpInput,
  TextButton,
} from '../../../../shared/ui';

// ============================================================
// Bước nhập OTP dùng chung cho cả 3 luồng: đăng nhập thiết bị mới,
// quên mật khẩu và đăng ký. Nhờ vậy 3 luồng có cùng bố cục, cùng
// bộ đếm gửi lại mã và cùng cách báo lỗi.
// ============================================================

const RESEND_COOLDOWN_SECONDS = 60;

export interface OtpStepProps {
  /** Email hiển thị trong câu "mã vừa gửi tới ..." (đã che nếu Backend trả về dạng che). */
  email: string;
  otp: string;
  onChangeOtp: (value: string) => void;
  onSubmit: () => void;
  onBack?: () => void;
  onResend?: () => void | Promise<void>;
  error?: string;
  isSubmitting?: boolean;
  submitLabel?: string;
  heading?: string;
  subtitle?: string;
  progress?: { current: number; total: number; label?: string };
}

export function OtpStep({
  email,
  otp,
  onChangeOtp,
  onSubmit,
  onBack,
  onResend,
  error,
  isSubmitting = false,
  submitLabel,
  heading,
  subtitle,
  progress,
}: OtpStepProps) {
  const { t } = useTranslation();
  const [secondsLeft, setSecondsLeft] = useState(RESEND_COOLDOWN_SECONDS);
  const [resentMessage, setResentMessage] = useState('');
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    intervalRef.current = setInterval(() => {
      setSecondsLeft((value) => (value > 0 ? value - 1 : 0));
    }, 1000);

    return () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
      }
    };
  }, []);

  const handleResend = async () => {
    if (secondsLeft > 0 || !onResend) {
      return;
    }
    await onResend();
    setSecondsLeft(RESEND_COOLDOWN_SECONDS);
    setResentMessage(t('auth.otp.resent'));
  };

  return (
    <AuthScaffold
      onBack={onBack}
      progress={progress}
      heading={heading ?? t('auth.otp.heading')}
      subtitle={subtitle ?? t('auth.otp.sentTo', { length: OTP_LENGTH, email })}
    >
      <OtpInput
        value={otp}
        onChange={onChangeOtp}
        onComplete={() => {
          if (!isSubmitting) {
            onSubmit();
          }
        }}
      />

      {!!error && (
        <Text className="ml-1 mt-3 text-[13px] font-medium text-ios-red">{error}</Text>
      )}
      {!error && !!resentMessage && (
        <Text className="ml-1 mt-3 text-[13px] font-medium text-ios-green">
          {resentMessage}
        </Text>
      )}

      <View className="mt-3 flex-row items-center justify-between px-1">
        {onBack ? (
          <TextButton title={t('auth.otp.changeEmail')} tone="muted" onPress={onBack} />
        ) : (
          <View />
        )}
        {!!onResend && (
          <TextButton
            title={
              secondsLeft > 0
                ? t('auth.otp.resendIn', { seconds: secondsLeft })
                : t('auth.otp.resend')
            }
            tone={secondsLeft > 0 ? 'muted' : 'primary'}
            disabled={secondsLeft > 0}
            onPress={handleResend}
          />
        )}
      </View>

      <Button
        title={submitLabel ?? t('auth.otp.verify')}
        isLoading={isSubmitting}
        disabled={otp.length !== OTP_LENGTH}
        onPress={onSubmit}
        className="mt-4"
      />
    </AuthScaffold>
  );
}
