import React, { useState } from 'react';
import { Alert, ScrollView, Text, View } from 'react-native';
import Constants from 'expo-constants';
import { LANGUAGE_OPTIONS, useTranslation } from '../../../core/config/i18n';
import { IOS_COLORS, useSettingsStore, useTheme } from '../../../core/config/theme';
import type { RootStackScreenProps } from '../../../core/navigation/navigation.types';
import { useAuthStore } from '../../../shared/store/auth.store';
import { ServerSettingsSheet } from '../../auth/ui/components/ServerSettingsSheet';
import {
  Appear,
  Avatar,
  Badge,
  Group,
  GroupTitle,
  ListRow,
  LockIcon,
  LogoutIcon,
  NavigationHeader,
  ScreenContainer,
  ServerIcon,
  ShieldIcon,
  UserIcon,
} from '../../../shared/ui';
import { QuickAccessEditor } from './components/QuickAccessEditor';
import { ThemePicker } from './components/ThemePicker';
import { UiStylePicker } from './components/UiStylePicker';

// ============================================================
// Cài đặt: giao diện (phong cách + màu chủ đề), menu truy cập nhanh, ngôn
// ngữ, tài khoản, hệ thống và giới thiệu. Bám đúng bố cục danh sách nhóm iOS.
// ============================================================

export function SettingsScreen({ navigation }: RootStackScreenProps<'Settings'>) {
  const { t, language, setLanguage } = useTranslation();
  const { themeId, uiStyle, setThemeId, setUiStyle } = useSettingsStore();
  const { user, logout, serverUrl, isBypassMode, setBypassMode } = useAuthStore();
  const { isGlass } = useTheme();

  const [serverSheetOpen, setServerSheetOpen] = useState(false);

  const appVersion = Constants.expoConfig?.version ?? '1.0.0';

  const notifyComingSoon = () =>
    Alert.alert(t('common.notice'), t('common.comingSoon'));

  const handleLogout = () => {
    Alert.alert(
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
        {/* Thẻ người dùng */}
        <Appear index={0}>
          <Group>
            <View className="flex-row items-center gap-3 p-4">
              <Avatar name={user?.fullName ?? user?.email} size={52} />
              <View className="min-w-0 flex-1">
                <Text
                  numberOfLines={1}
                  className={[
                    'text-[17px] font-semibold tracking-tight',
                    isGlass ? 'text-white' : 'text-ios-label',
                  ].join(' ')}
                >
                  {user?.fullName || user?.email?.split('@')[0] || t('roles.student')}
                </Text>
                <Text
                  numberOfLines={1}
                  className={[
                    'mt-[2px] text-[13px]',
                    isGlass ? 'text-white/55' : 'text-ios-secondary',
                  ].join(' ')}
                >
                  {user?.email}
                </Text>
                <View className="mt-[6px] flex-row gap-2">
                  <Badge label={t(`roles.${user?.role ?? 'student'}`)} />
                  {isBypassMode && <Badge label="BYPASS" tone="warning" />}
                </View>
              </View>
            </View>
          </Group>
        </Appear>

        {/* Giao diện */}
        <Appear index={1}>
          <GroupTitle>{t('settings.sections.appearance')}</GroupTitle>
          <Text
            className={[
              'mb-[10px] ml-1 text-[13px]',
              isGlass ? 'text-white/55' : 'text-ios-secondary',
            ].join(' ')}
          >
            {t('settings.uiStyle.label')}
          </Text>
          <UiStylePicker value={uiStyle} onChange={setUiStyle} />

          <Text
            className={[
              'mb-[10px] ml-1 mt-6 text-[13px]',
              isGlass ? 'text-white/55' : 'text-ios-secondary',
            ].join(' ')}
          >
            {t('settings.theme.desc')}
          </Text>
          <ThemePicker value={themeId} onChange={setThemeId} />
        </Appear>

        {/* Menu truy cập nhanh */}
        <Appear index={2}>
          <GroupTitle>{t('settings.sections.quickAccess')}</GroupTitle>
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
              tint={IOS_COLORS.blue}
              icon={<UserIcon size={17} color="#ffffff" strokeWidth={2.1} />}
              title={t('settings.account.profile')}
              onPress={() => navigation.navigate('MainTabs', { screen: 'Profile' })}
            />
            <ListRow
              tint={IOS_COLORS.orange}
              icon={<LockIcon size={17} color="#ffffff" strokeWidth={2.1} />}
              title={t('settings.account.changePassword')}
              onPress={() => navigation.navigate('ChangePassword')}
            />
            <ListRow
              tint={IOS_COLORS.indigo}
              icon={<ShieldIcon size={17} color="#ffffff" strokeWidth={2.1} />}
              title={t('settings.account.devices')}
              onPress={() => navigation.navigate('TrustedDevices')}
            />
            <ListRow
              tint={IOS_COLORS.red}
              icon={<LogoutIcon size={17} color="#ffffff" strokeWidth={2.1} />}
              title={t('settings.account.logout')}
              destructive
              showChevron={false}
              onPress={handleLogout}
              last
            />
          </Group>
        </Appear>

        {/* Hệ thống */}
        <Appear index={5}>
          <GroupTitle>{t('settings.sections.system')}</GroupTitle>
          <Group>
            <ListRow
              tint={IOS_COLORS.gray}
              icon={<ServerIcon size={17} color="#ffffff" strokeWidth={2.1} />}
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

          <Text
            className={[
              'mt-6 text-center text-[12px]',
              isGlass ? 'text-white/35' : 'text-ios-tertiary',
            ].join(' ')}
          >
            {t('common.appName')} · {appVersion}
          </Text>
        </Appear>
      </ScrollView>

      <ServerSettingsSheet
        visible={serverSheetOpen}
        onClose={() => setServerSheetOpen(false)}
      />
    </ScreenContainer>
  );
}
