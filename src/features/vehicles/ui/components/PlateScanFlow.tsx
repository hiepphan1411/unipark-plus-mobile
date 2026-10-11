import React, { useState } from 'react';
import { ActivityIndicator, Image, View } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { useTranslation } from '../../../../core/config/i18n';
import { useTheme } from '../../../../core/config/theme';
import { vehicleService } from '../../../../shared/services/parking.service';
import { getApiErrorMessage } from '../../../../shared/utils/api-error.util';
import type { PlateRecognitionResult } from '../../../../shared/models/user.model';
import { useLoadingStore } from '../../../../shared/store/loading.store';
import {
  Button,
  CameraIcon,
  ChevronRightIcon,
  ImageIcon,
  OptionCard,
  showAlert,
  Text,
  TextButton,
} from '../../../../shared/ui';
import {
  DEFAULT_VEHICLE_VALUES,
  VehicleForm,
  type VehicleFormValues,
} from './VehicleForm';

// ============================================================
// PlateScanFlow - chụp/chọn ảnh biển số -> gửi AI nhận diện (Backend tự
// thử lại nhiều lần nếu độ tin cậy chưa đạt) -> khách hàng xem/sửa rồi
// xác nhận. KHÔNG tự lưu xe - màn cha (VehiclesScreen/RegisterScreen)
// nhận `onConfirmed` để gọi registerVehicle như luồng nhập tay hiện có.
// ============================================================

type ScanStep = 'pick' | 'recognizing' | 'confirm' | 'failed';

/** Khung cố định cho icon đầu dòng của thẻ lựa chọn - không nền, chỉ giữ thẳng hàng. */
export function MethodIcon({ children }: { children: React.ReactNode }) {
  return <View className="w-[30px] items-center">{children}</View>;
}

export function PlateScanFlow({
  onConfirmed,
  onManualFallback,
  isSaving = false,
  saveError,
}: {
  onConfirmed: (values: VehicleFormValues) => void | Promise<void>;
  onManualFallback: () => void;
  isSaving?: boolean;
  /** Lỗi từ lần lưu gần nhất do màn cha trả về (vd biển số đã đăng ký) - hiển thị lại trong bước xác nhận. */
  saveError?: string;
}) {
  const { t, language } = useTranslation();
  const { palette, ios } = useTheme();
  const iconColor = palette.primary;

  const [step, setStep] = useState<ScanStep>('pick');
  const [photo, setPhoto] = useState<ImagePicker.ImagePickerAsset | null>(null);
  const [result, setResult] = useState<PlateRecognitionResult | null>(null);
  const [values, setValues] = useState<VehicleFormValues>(DEFAULT_VEHICLE_VALUES);
  const [error, setError] = useState('');

  const ensurePermission = async (kind: 'camera' | 'library') => {
    const { status } =
      kind === 'camera'
        ? await ImagePicker.requestCameraPermissionsAsync()
        : await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== 'granted') {
      showAlert(t('vehicles.scan.permissionDeniedTitle'), t('vehicles.scan.permissionDenied'));
      return false;
    }
    return true;
  };

  const handlePickFromCamera = async () => {
    if (!(await ensurePermission('camera'))) return;
    const res = await ImagePicker.launchCameraAsync({ mediaTypes: ['images'], quality: 0.8 });
    if (!res.canceled && res.assets[0]) setPhoto(res.assets[0]);
  };

  const handlePickFromLibrary = async () => {
    if (!(await ensurePermission('library'))) return;
    const res = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 0.8 });
    if (!res.canceled && res.assets[0]) setPhoto(res.assets[0]);
  };

  const handleSubmitPhoto = async () => {
    if (!photo) return;
    setStep('recognizing');
    setError('');
    try {
      const recognized = await useLoadingStore
        .getState()
        .withLoading(
          () =>
            vehicleService.recognizePlate({
              uri: photo.uri,
              name: photo.fileName ?? `plate-${Date.now()}.jpg`,
              type: photo.mimeType ?? 'image/jpeg',
            }),
          t('vehicles.scan.recognizing')
        );
      setResult(recognized);
      setValues((current) => ({ ...current, plate: recognized.plate }));
      setStep('confirm');
    } catch (err) {
      setError(getApiErrorMessage(err, language));
      setStep('failed');
    }
  };

  const handleRetake = () => {
    if (isSaving) return;
    setPhoto(null);
    setResult(null);
    setError('');
    setStep('pick');
  };

  if (step === 'recognizing') {
    return (
      <View className="items-center gap-3 py-10">
        <ActivityIndicator size="large" color={iconColor} />
        <Text className="text-[14px] text-ios-secondary">{t('vehicles.scan.recognizing')}</Text>
      </View>
    );
  }

  if (step === 'confirm' && result) {
    return (
      <View className="gap-4">
        {result.annotatedImage && (
          <Image
            source={{ uri: result.annotatedImage }}
            className="h-56 w-full rounded-[20px] bg-ios-fill"
            resizeMode="contain"
          />
        )}
        <Text className="px-1 text-[14px] leading-[19px] text-ios-secondary">
          {t('vehicles.scan.confirmDesc')}
        </Text>
        <VehicleForm
          values={values}
          onChange={(patch) => setValues((current) => ({ ...current, ...patch }))}
          errors={{ plate: saveError }}
        />
        <Button
          title={t('common.confirm')}
          isLoading={isSaving}
          disabled={isSaving}
          onPress={() => onConfirmed(values)}
        />
        <TextButton
          title={t('vehicles.scan.retake')}
          tone="muted"
          disabled={isSaving}
          onPress={handleRetake}
        />
      </View>
    );
  }

  if (step === 'failed') {
    return (
      <View className="gap-4">
        <Text className="px-1 text-[14px] leading-[19px] text-ios-red">
          {error || t('vehicles.scan.failedTitle')}
        </Text>
        <Button title={t('vehicles.scan.retake')} onPress={handleRetake} />
        <TextButton
          title={t('vehicles.scan.manualEntry')}
          tone="muted"
          onPress={onManualFallback}
        />
      </View>
    );
  }

  return (
    <View className="gap-3">
      {photo ? (
        <>
          <Image
            source={{ uri: photo.uri }}
            className="h-56 w-full rounded-[20px] bg-ios-fill"
            resizeMode="contain"
          />
          <Button title={t('vehicles.scan.submit')} onPress={handleSubmitPhoto} />
          <TextButton
            title={t('vehicles.scan.retake')}
            tone="muted"
            onPress={() => setPhoto(null)}
          />
        </>
      ) : (
        <>
          <OptionCard
            title={t('vehicles.scan.takePhoto')}
            leading={
              <MethodIcon>
                <CameraIcon size={24} color={iconColor} strokeWidth={1.8} />
              </MethodIcon>
            }
            trailing={<ChevronRightIcon color={ios.tertiary} />}
            onPress={handlePickFromCamera}
          />
          <OptionCard
            title={t('vehicles.scan.pickFromLibrary')}
            leading={
              <MethodIcon>
                <ImageIcon size={24} color={iconColor} strokeWidth={1.8} />
              </MethodIcon>
            }
            trailing={<ChevronRightIcon color={ios.tertiary} />}
            onPress={handlePickFromLibrary}
          />
          <TextButton
            title={t('vehicles.scan.manualEntry')}
            tone="muted"
            className="items-center"
            onPress={onManualFallback}
          />
        </>
      )}
    </View>
  );
}
