import React, { useState } from 'react';
import { useTranslation } from '../../../core/config/i18n';
import type { RootStackScreenProps } from '../../../core/navigation/navigation.types';
import { authService } from '../../../shared/services/auth.service';
import { paymentService, vehicleService } from '../../../shared/services/parking.service';
import { useAuthStore } from '../../../shared/store/auth.store';
import { useLoadingStore } from '../../../shared/store/loading.store';
import { getApiErrorMessage, isHttpStatus } from '../../../shared/utils/api-error.util';
import {
  birthDateToIso,
  isValidEmail,
  isValidPassword,
} from '../../../shared/utils/format.util';
import type { ServicePackage } from '../../../shared/models/user.model';
import { OTP_LENGTH } from '../../../shared/ui';
import {
  DEFAULT_VEHICLE_VALUES,
  type VehicleFormValues,
} from '../../vehicles/ui/components/VehicleForm';
import { OtpStep } from './components/OtpStep';
import { RegisterInfoStep, type RegisterInfoValues } from './components/RegisterInfoStep';
import { RegisterOfferStep } from './components/RegisterOfferStep';
import { RegisterPasswordStep } from './components/RegisterPasswordStep';
import { RegisterVehicleStep } from './components/RegisterVehicleStep';
import { ServerSettingsSheet } from './components/ServerSettingsSheet';
import { WelcomeIntro } from './components/WelcomeIntro';

// ============================================================
// Đăng ký 4 bước:
//   1. Thông tin cá nhân  -> POST /auth/registration/start (gửi OTP)
//   2. OTP + đặt mật khẩu -> verify-otp rồi complete (tài khoản có hiệu lực)
//   3. Khai báo xe        -> POST /vehicle-checkin/vehicles (có thể bỏ qua)
//   4. Mời mua gói/nạp ví -> (có thể bỏ qua) rồi tới màn chào mừng
//
// Sau bước 2, token đã được lưu nhưng CHƯA bật isAuthenticated - nếu bật ngay,
// RootNavigator sẽ đổi sang stack chính và cắt mất bước 3, 4. Phiên chỉ được kích
// hoạt khi người dùng bấm "Bắt đầu sử dụng" ở màn chào mừng.
// ============================================================

type Step = 'info' | 'otp' | 'password' | 'vehicle' | 'offer' | 'welcome';

const TOTAL_STEPS = 4;
const STEP_INDEX: Record<Step, number> = {
  info: 1,
  otp: 2,
  password: 2,
  vehicle: 3,
  offer: 4,
  welcome: 4,
};

export function RegisterScreen({ navigation }: RootStackScreenProps<'Register'>) {
  const { t, language } = useTranslation();
  const { applySession, activateSession, setOnboardingTarget } = useAuthStore();

  const [step, setStep] = useState<Step>('info');
  const [isBusy, setIsBusy] = useState(false);
  const [error, setError] = useState('');
  const [serverSheetOpen, setServerSheetOpen] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<
    Partial<Record<keyof RegisterInfoValues, string>>
  >({});

  const [info, setInfo] = useState<RegisterInfoValues>({
    fullName: '',
    birthDate: '',
    email: '',
  });
  const [maskedEmail, setMaskedEmail] = useState('');
  const [otp, setOtp] = useState('');
  const [registrationToken, setRegistrationToken] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [vehicle, setVehicle] = useState<VehicleFormValues>(DEFAULT_VEHICLE_VALUES);
  const [packages, setPackages] = useState<ServicePackage[]>([]);
  const [isLoadingPackages, setIsLoadingPackages] = useState(false);
  const [addedVehicle, setAddedVehicle] = useState(false);

  const progress = (current: number) => ({
    current,
    total: TOTAL_STEPS,
    label: t('auth.register.stepLabel', { current, total: TOTAL_STEPS }),
  });

  // --- Bước 1 ---
  const handleStartRegistration = async () => {
    const nextErrors: Partial<Record<keyof RegisterInfoValues, string>> = {};
    const isoBirthDate = birthDateToIso(info.birthDate);

    if (info.fullName.trim().length < 2) {
      nextErrors.fullName = t('auth.register.errors.fullNameRequired');
    }
    if (!isoBirthDate) {
      nextErrors.birthDate = t('auth.register.errors.birthDateInvalid');
    }
    if (!isValidEmail(info.email)) {
      nextErrors.email = t('auth.register.errors.emailInvalid');
    }

    setFieldErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0 || !isoBirthDate) {
      return;
    }

    setIsBusy(true);
    setError('');
    try {
      const result = await useLoadingStore
        .getState()
        .withLoading(
          () =>
            authService.startRegistration({
              email: info.email,
              fullName: info.fullName,
              gender: 'other',
              dateOfBirth: isoBirthDate,
            }),
          t('common.loading')
        );
      setMaskedEmail(result.maskedEmail);
      setOtp('');
      setStep('otp');
    } catch (err) {
      if (isHttpStatus(err, 409)) {
        setFieldErrors({ email: t('auth.register.errors.emailTaken') });
      } else {
        setError(getApiErrorMessage(err, language));
      }
    } finally {
      setIsBusy(false);
    }
  };

  // --- Bước 2a: OTP ---
  const handleVerifyOtp = async () => {
    if (isBusy) {
      return;
    }
    if (otp.length !== OTP_LENGTH) {
      setError(t('auth.otp.errors.incomplete', { length: OTP_LENGTH }));
      return;
    }

    setIsBusy(true);
    setError('');
    try {
      const token = await useLoadingStore
        .getState()
        .withLoading(
          () => authService.verifyRegistrationOtp(info.email, otp),
          t('common.loading')
        );
      setRegistrationToken(token);
      setStep('password');
    } catch (err) {
      setError(getApiErrorMessage(err, language));
    } finally {
      setIsBusy(false);
    }
  };

  // --- Bước 2b: đặt mật khẩu, tài khoản bắt đầu có hiệu lực ---
  const handleCompleteRegistration = async () => {
    if (!isValidPassword(password)) {
      setError(t('auth.forgot.errors.tooShort'));
      return;
    }
    if (password !== confirmPassword) {
      setError(t('auth.forgot.errors.mismatch'));
      return;
    }

    setIsBusy(true);
    setError('');
    try {
      const session = await useLoadingStore
        .getState()
        .withLoading(
          () =>
            authService.completeRegistration({
              registrationToken,
              password,
            }),
          t('common.loading')
        );
      // activate=false: giữ màn đăng ký để đi tiếp bước 3 và 4.
      await applySession(session, false);
      void loadPackages();
      setStep('vehicle');
    } catch (err) {
      setError(getApiErrorMessage(err, language));
    } finally {
      setIsBusy(false);
    }
  };

  const loadPackages = async () => {
    setIsLoadingPackages(true);
    try {
      setPackages(await paymentService.listPackages());
    } catch {
      // Không lấy được danh mục gói thì bước 4 vẫn hiển thị nội dung giới thiệu mặc định.
    } finally {
      setIsLoadingPackages(false);
    }
  };

  // --- Bước 3: khai báo xe ---
  const saveVehicle = async (input: VehicleFormValues) => {
    setIsBusy(true);
    setError('');
    try {
      await useLoadingStore
        .getState()
        .withLoading(
          () =>
            vehicleService.registerVehicle({
              plate: input.plate,
              vehicleType: input.vehicleType,
              brandName: input.brandName || undefined,
            }),
          t('common.loading')
        );
      setAddedVehicle(true);
      setStep('offer');
    } catch (err) {
      setError(getApiErrorMessage(err, language));
    } finally {
      setIsBusy(false);
    }
  };

  const handleAddVehicle = () => void saveVehicle(vehicle);

  // --- Bước 4 -> màn chào mừng ---
  const handleChooseOffer = () => {
    setOnboardingTarget('Wallet');
    setStep('welcome');
  };

  const handleSkipOffer = () => {
    setOnboardingTarget(null);
    setStep('welcome');
  };

  const completedSteps = [
    t('auth.register.steps.verify'),
    ...(addedVehicle ? [t('auth.register.steps.vehicle')] : []),
    t('auth.login.steps.three'),
  ];

  switch (step) {
    case 'info':
      return (
        <>
          <RegisterInfoStep
            values={info}
            onChange={(patch) => {
              setInfo((current) => ({ ...current, ...patch }));
              setFieldErrors({});
              setError('');
            }}
            onSubmit={handleStartRegistration}
            onBack={() => navigation.goBack()}
            onOpenServerSettings={() => setServerSheetOpen(true)}
            errors={{ ...fieldErrors, form: error }}
            isSubmitting={isBusy}
            progress={progress(1)}
          />
          <ServerSettingsSheet
            visible={serverSheetOpen}
            onClose={() => setServerSheetOpen(false)}
          />
        </>
      );

    case 'otp':
      return (
        <OtpStep
          email={maskedEmail}
          otp={otp}
          onChangeOtp={(value) => {
            setOtp(value);
            setError('');
          }}
          onSubmit={handleVerifyOtp}
          onBack={() => setStep('info')}
          onResend={() => authService.resendVerificationOtp(info.email)}
          error={error}
          isSubmitting={isBusy}
          progress={progress(2)}
          heading={t('auth.register.verify.heading')}
          subtitle={t('auth.register.verify.subtitle', {
            length: OTP_LENGTH,
            email: maskedEmail,
          })}
        />
      );

    case 'password':
      return (
        <RegisterPasswordStep
          password={password}
          confirmPassword={confirmPassword}
          onChange={(patch) => {
            if (patch.password !== undefined) setPassword(patch.password);
            if (patch.confirmPassword !== undefined)
              setConfirmPassword(patch.confirmPassword);
            setError('');
          }}
          onSubmit={handleCompleteRegistration}
          onBack={() => setStep('otp')}
          error={error}
          isSubmitting={isBusy}
          progress={progress(2)}
        />
      );

    case 'vehicle':
      return (
        <RegisterVehicleStep
          values={vehicle}
          onChange={(patch) => {
            setVehicle((current) => ({ ...current, ...patch }));
            setError('');
          }}
          onSubmit={handleAddVehicle}
          onSubmitScanned={saveVehicle}
          onSkip={() => setStep('offer')}
          error={error}
          isSubmitting={isBusy}
          progress={progress(3)}
        />
      );

    case 'offer':
      return (
        <RegisterOfferStep
          packages={packages}
          isLoadingPackages={isLoadingPackages}
          onChoose={handleChooseOffer}
          onSkip={handleSkipOffer}
          progress={progress(4)}
        />
      );

    case 'welcome':
      return (
        <WelcomeIntro
          name={info.fullName.trim()}
          completedSteps={completedSteps}
          onStart={activateSession}
        />
      );
  }
}
