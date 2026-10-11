import React, { useEffect, useState } from 'react';
import { View } from 'react-native';
import { useTranslation } from '../../../../core/config/i18n';
import { DEFAULT_BACKEND_URL } from '../../../../shared/constants/api.constants';
import { useAuthStore } from '../../../../shared/store/auth.store';
import {
  Button,
  Group,
  ListRow,
  ServerIcon,
  Sheet,
  Text,
  TextButton,
  TextField,
  useMutedIconColor,
} from '../../../../shared/ui';

// ============================================================
// Cấu hình dành cho lúc phát triển: địa chỉ Backend (mặc định là máy chủ chung
// DEFAULT_BACKEND_URL) và chế độ bỏ qua đăng nhập. Đặt trong bảng trượt để màn đăng nhập
// giữ được bố cục sạch.
// ============================================================

export function ServerSettingsSheet({
  visible,
  onClose,
}: {
  visible: boolean;
  onClose: () => void;
}) {
  const { t } = useTranslation();
  const iconColor = useMutedIconColor();
  const { serverUrl, updateServerUrl, resetServerUrl, isBypassMode, setBypassMode } =
    useAuthStore();
  const [draftUrl, setDraftUrl] = useState(serverUrl);

  useEffect(() => {
    if (visible) {
      setDraftUrl(serverUrl);
    }
  }, [visible, serverUrl]);

  const handleSave = () => {
    const trimmed = draftUrl.trim();
    if (trimmed) {
      updateServerUrl(trimmed);
    }
    onClose();
  };

  const handleUseDefault = () => {
    resetServerUrl();
    setDraftUrl(DEFAULT_BACKEND_URL);
  };

  return (
    <Sheet
      visible={visible}
      onClose={onClose}
      title={t('settings.system.serverUrl')}
      description={t('settings.system.serverUrlDesc')}
      footer={<Button title={t('common.save')} onPress={handleSave} />}
    >
      <TextField
        leftIcon={<ServerIcon size={20} color={iconColor} />}
        label={t('settings.system.serverUrl')}
        value={draftUrl}
        onChangeText={setDraftUrl}
        placeholder={DEFAULT_BACKEND_URL}
        autoCapitalize="none"
        autoCorrect={false}
        keyboardType="url"
      />

      {serverUrl !== DEFAULT_BACKEND_URL && (
        <TextButton
          title={t('settings.system.useDefault')}
          className="mt-1 self-start px-4"
          onPress={handleUseDefault}
        />
      )}

      <View className="mt-4">
        <Group>
          <ListRow
            title={t('settings.system.bypass')}
            subtitle={t('settings.system.bypassDesc')}
            switchValue={isBypassMode}
            onSwitchChange={setBypassMode}
            last
          />
        </Group>
      </View>

      <Text numberOfLines={2} className="mt-3 px-4 text-[13px] leading-[18px] text-ios-secondary">
        {t('settings.system.currentUrl', { url: serverUrl })}
      </Text>
    </Sheet>
  );
}
