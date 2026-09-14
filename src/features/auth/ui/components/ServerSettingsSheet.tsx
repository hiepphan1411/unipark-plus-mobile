import React, { useEffect, useState } from 'react';
import { Text, View } from 'react-native';
import { useTranslation } from '../../../../core/config/i18n';
import { useTheme } from '../../../../core/config/theme';
import { useAuthStore } from '../../../../shared/store/auth.store';
import {
  Button,
  Group,
  ListRow,
  ServerIcon,
  Sheet,
  TextField,
  useMutedIconColor,
} from '../../../../shared/ui';

// ============================================================
// Cấu hình dành cho lúc phát triển: địa chỉ Backend và chế độ bỏ qua
// đăng nhập. Đặt trong bảng trượt để màn đăng nhập giữ được bố cục sạch.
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
  const { isGlass } = useTheme();
  const { serverUrl, updateServerUrl, isBypassMode, setBypassMode } = useAuthStore();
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
        placeholder="http://192.168.1.10:3000"
        autoCapitalize="none"
        autoCorrect={false}
        keyboardType="url"
      />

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

      <Text
        numberOfLines={2}
        className={[
          'mt-3 px-1 text-[12px] leading-[17px]',
          isGlass ? 'text-white/50' : 'text-ios-secondary',
        ].join(' ')}
      >
        {serverUrl}
      </Text>
    </Sheet>
  );
}
