import React, { useState } from 'react';
import { Platform, View } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { useTranslation } from '../../../../core/config/i18n';
import { useTheme } from '../../../../core/config/theme';
import {
  useAvatarStore,
  useCurrentAvatarUri,
  useCurrentUserKey,
} from '../../../../shared/store/avatar.store';
import { useAuthStore } from '../../../../shared/store/auth.store';
import { useLoadingStore } from '../../../../shared/store/loading.store';
import {
  CameraIcon,
  EyeIcon,
  Group,
  ImageIcon,
  ImageViewer,
  ListRow,
  MinusCircleIcon,
  PressableScale,
  Sheet,
  showAlert,
  UserAvatar,
} from '../../../../shared/ui';

// ============================================================
// Ảnh đại diện trên thẻ hồ sơ: chạm để mở bảng lựa chọn (xem ảnh, chọn từ thư viện, chụp mới,
// xoá). Ảnh được cắt vuông ngay lúc chọn nên avatar tròn không bị méo.
//
// Hiện chỉ lưu trên máy (avatar.service.ts); khi có S3 chỉ đổi phần lưu, màn này giữ nguyên.
// ============================================================

const PICKER_OPTIONS: ImagePicker.ImagePickerOptions = {
  mediaTypes: ['images'],
  allowsEditing: true,
  aspect: [1, 1],
  quality: 0.8,
};

export function AvatarEditor({ size = 88 }: { size?: number }) {
  const { t } = useTranslation();
  const { palette, ios } = useTheme();
  const user = useAuthStore((s) => s.user);
  const userKey = useCurrentUserKey();
  const avatarUri = useCurrentAvatarUri();
  const setAvatar = useAvatarStore((s) => s.setAvatar);
  const removeAvatar = useAvatarStore((s) => s.removeAvatar);

  const [optionsOpen, setOptionsOpen] = useState(false);
  const [viewerOpen, setViewerOpen] = useState(false);

  const saveAsset = async (result: ImagePicker.ImagePickerResult) => {
    if (result.canceled || !result.assets[0] || !userKey) {
      return;
    }
    const uri = result.assets[0].uri;
    try {
      await useLoadingStore
        .getState()
        .withLoading(() => setAvatar(userKey, uri), t('profile.avatar.saving'));
    } catch {
      showAlert(t('common.error'), t('profile.avatar.saveError'), undefined, { tone: 'danger' });
    }
  };

  const pickFromLibrary = async () => {
    setOptionsOpen(false);
    // Bộ chọn ảnh của hệ thống (iOS 14+, Android 13+) không cần xin quyền thư viện.
    await saveAsset(await ImagePicker.launchImageLibraryAsync(PICKER_OPTIONS));
  };

  const takePhoto = async () => {
    setOptionsOpen(false);
    const { status } = await ImagePicker.requestCameraPermissionsAsync();
    if (status !== 'granted') {
      showAlert(t('profile.avatar.permissionTitle'), t('profile.avatar.permissionDesc'));
      return;
    }
    await saveAsset(await ImagePicker.launchCameraAsync(PICKER_OPTIONS));
  };

  const confirmRemove = () => {
    setOptionsOpen(false);
    if (!userKey) {
      return;
    }
    showAlert(t('profile.avatar.removeTitle'), t('profile.avatar.removeDesc'), [
      { text: t('common.cancel'), style: 'cancel' },
      {
        text: t('profile.avatar.remove'),
        style: 'destructive',
        onPress: () => removeAvatar(userKey),
      },
    ]);
  };

  const badgeSize = Math.round(size * 0.34);

  return (
    <>
      <PressableScale
        onPress={() => setOptionsOpen(true)}
        scaleTo={0.94}
        accessibilityRole="button"
        accessibilityLabel={t('profile.avatar.title')}
      >
        <UserAvatar size={size} ring />
        {/* Huy hiệu máy ảnh báo rằng avatar chạm vào để đổi được */}
        <View
          style={{ width: badgeSize, height: badgeSize, borderRadius: badgeSize / 2 }}
          className="absolute bottom-0 right-0 items-center justify-center border-[2.5px] border-ios-card bg-primary"
        >
          <CameraIcon size={Math.round(badgeSize * 0.5)} color={palette.onPrimary} strokeWidth={2.2} />
        </View>
      </PressableScale>

      <Sheet
        visible={optionsOpen}
        onClose={() => setOptionsOpen(false)}
        title={t('profile.avatar.title')}
        description={t('profile.avatar.desc')}
      >
        <Group>
          {!!avatarUri && (
            <ListRow
              icon={<EyeIcon size={21} color={palette.primary} />}
              title={t('profile.avatar.view')}
              onPress={() => {
                setOptionsOpen(false);
                setViewerOpen(true);
              }}
            />
          )}
          <ListRow
            icon={<ImageIcon size={21} color={palette.primary} />}
            title={t('profile.avatar.pickLibrary')}
            onPress={() => void pickFromLibrary()}
            last={!avatarUri && Platform.OS === 'web'}
          />
          {/* Web không có máy ảnh qua image-picker - ẩn lựa chọn chụp mới */}
          {Platform.OS !== 'web' && (
            <ListRow
              icon={<CameraIcon size={21} color={palette.primary} />}
              title={t('profile.avatar.takePhoto')}
              onPress={() => void takePhoto()}
              last={!avatarUri}
            />
          )}
          {!!avatarUri && (
            <ListRow
              icon={<MinusCircleIcon size={21} color={ios.red} />}
              title={t('profile.avatar.remove')}
              destructive
              onPress={confirmRemove}
              showChevron={false}
              last
            />
          )}
        </Group>
      </Sheet>

      <ImageViewer
        visible={viewerOpen}
        uri={avatarUri}
        circular
        title={user?.fullName || user?.email || undefined}
        onClose={() => setViewerOpen(false)}
      />
    </>
  );
}
