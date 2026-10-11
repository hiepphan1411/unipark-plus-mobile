import React, { useState } from 'react';
import { ScrollView, View } from 'react-native';
import Constants from 'expo-constants';
import { LANGUAGE_OPTIONS, useTranslation } from '../../../core/config/i18n';
import { useSettingsStore, useTheme } from '../../../core/config/theme';
import type { RootStackScreenProps } from '../../../core/navigation/navigation.types';
import { useAuthStore } from '../../../shared/store/auth.store';
import { ServerSettingsSheet } from '../../auth/ui/components/ServerSettingsSheet';
import {
  Appear,
  ChevronRightIcon,
  Group,
  GroupTitle,
  ListRow,
  NavigationHeader,
  PressableScale,
  ScreenContainer,
  showAlert,
  Text,
  UserAvatar,
} from '../../../shared/ui';
import { QuickAccessEditor } from './components/QuickAccessEditor';
import { ThemePicker } from './components/ThemePicker';
import { UiStylePicker } from './components/UiStylePicker';

// ============================================================
// Cài đặt: giao diện (sáng/tối + màu nhấn), menu truy cập nhanh, ngôn ngữ,
// tài khoản, hệ thống và giới thiệu. Bám đúng bố cục danh sách nhóm iOS: không icon
// trang trí, Đăng xuất là một nhóm riêng ở cuối.
// ============================================================

export function SettingsScreen({ navigation }: RootStackScreenProps<'Settings'>) {
  const { t, language, setLanguage } = useTranslation();
  const { themeId, uiStyle, setThemeId, setUiStyle, displaySize } = useSettingsStore();
  const { ios } = useTheme();
  const { user, logout, serverUrl, isBypassMode, setBypassMode } = useAuthStore();

  const [serverSheetOpen, setServerSheetOpen] = useState(false);

  const appVersion = Constants.expoConfig?.version ?? '1.0.0';

  const notifyComingSoon = () =>
    showAlert(t('common.notice'), t('common.comingSoon'));

  const handleLogout = () => {
    showAlert(
      t('settings.account.logoutConfirmTitle'),
      t('settings.account.logoutConfirmDesc'),
      [
        { text: t('common.cancel'), style: 'cancel' },
        {
          text: t('settings.account.logout'),
          style: 'destructive',
          onPress: () => {
            void logout();
          },
        },
      ]
    );
  };

  return (
    <ScreenContainer>
      <NavigationHeader title={t('settings.title')} onBack={() => navigation.goBack()} />

      <ScrollView
        contentContainerStyle={{ padding: 16, paddingBottom: 56 }}
        showsVerticalScrollIndicator={false}
      >
        {/* Thẻ người dùng - chạm để mở hồ sơ, giống thẻ tài khoản đầu Cài đặt của iOS */}
        <Appear index={0}>
          <Group>
            <PressableScale
              onPress={() => navigation.navigate('MainTabs', { screen: 'Profile' })}
              scaleTo={0.99}
              dimTo={0.7}
              className="active:bg-ios-ink/[0.05]"
            >
              <View className="flex-row items-center gap-3 p-4">
                <UserAvatar size={56} />
                <View className="min-w-0 flex-1">
                  <Text
                    numberOfLines={1}
                    className="text-[19px] font-semibold tracking-tight text-ios-label"
                  >
                    {user?.fullName || user?.email?.split('@')[0] || t('roles.student')}
                  </Text>
                  <Text numberOfLines={1} className="mt-[2px] text-[14px] text-ios-secondary">
                    {user?.email}
                  </Text>
                </View>
                <ChevronRightIcon color={ios.tertiary} />
              </View>
            </PressableScale>
          </Group>
        </Appear>

        {/* Giao diện */}
        <Appear index={1}>
          <GroupTitle>{t('settings.uiStyle.label')}</GroupTitle>
          <UiStylePicker value={uiStyle} onChange={setUiStyle} />

          <GroupTitle>{t('settings.theme.label')}</GroupTitle>
          <ThemePicker value={themeId} onChange={setThemeId} />

          <View className="mt-3">
            <Group>
              <ListRow
                title={t('customize.title')}
                subtitle={t('customize.entryDesc')}
                onPress={() => navigation.navigate('HomeCustomize')}
              />
              <ListRow
                title={t('displaySize.title')}
                value={t(`displaySize.presets.${displaySize}`)}
                onPress={() => navigation.navigate('DisplaySize')}
                last
              />
            </Group>
          </View>
        </Appear>

        {/* Menu truy cập nhanh */}
        <Appear index={2}>
          <QuickAccessEditor />
        </Appear>

        {/* Ngôn ngữ */}
        <Appear index={3}>
          <GroupTitle>{t('settings.sections.language')}</GroupTitle>
          <Group>
            {LANGUAGE_OPTIONS.map((option, index) => (
              <ListRow
                key={option.id}
                title={t(option.labelKey)}
                selected={language === option.id}
                onPress={() => setLanguage(option.id)}
                showChevron={false}
                last={index === LANGUAGE_OPTIONS.length - 1}
              />
            ))}
          </Group>
        </Appear>

        {/* Tài khoản */}
        <Appear index={4}>
          <GroupTitle>{t('settings.sections.account')}</GroupTitle>
          <Group>
            <ListRow
              title={t('settings.account.changePassword')}
              onPress={() => navigation.navigate('ChangePassword')}
            />
            <ListRow
              title={t('settings.account.devices')}
              onPress={() => navigation.navigate('TrustedDevices')}
              last
            />
          </Group>
        </Appear>

        {/* Hệ thống */}
        <Appear index={5}>
          <GroupTitle>{t('settings.sections.system')}</GroupTitle>
          <Group>
            <ListRow
              title={t('settings.system.serverUrl')}
              subtitle={serverUrl}
              onPress={() => setServerSheetOpen(true)}
            />
            <ListRow
              title={t('settings.system.bypass')}
              subtitle={t('settings.system.bypassDesc')}
              switchValue={isBypassMode}
              onSwitchChange={setBypassMode}
              last
            />
          </Group>
        </Appear>

        {/* Giới thiệu */}
        <Appear index={6}>
          <GroupTitle>{t('settings.sections.about')}</GroupTitle>
          <Group>
            <ListRow
              title={t('settings.about.version')}
              value={appVersion}
              showChevron={false}
            />
            <ListRow title={t('settings.about.terms')} onPress={notifyComingSoon} />
            <ListRow title={t('settings.about.privacy')} onPress={notifyComingSoon} last />
          </Group>

          <View className="mt-6">
            <Group>
              <ListRow
                title={t('settings.account.logout')}
                destructive
                centered
                onPress={handleLogout}
                last
              />
            </Group>
          </View>
        </Appear>
      </ScrollView>

      <ServerSettingsSheet
        visible={serverSheetOpen}
        onClose={() => setServerSheetOpen(false)}
      />
    </ScreenContainer>
  );
}
