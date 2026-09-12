import React from 'react';
import { Modal, Pressable, ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { IOS_COLORS } from '../../core/config/theme';
import { CloseIcon } from './icons';

// ============================================================
// Bảng trượt từ dưới lên (bottom sheet) kiểu iOS – dùng cho
// form khai báo xe, mã QR, cấu hình máy chủ…
// ============================================================

export function Sheet({
  visible,
  onClose,
  title,
  description,
  children,
  footer,
}: {
  visible: boolean;
  onClose: () => void;
  title: string;
  description?: string;
  children: React.ReactNode;
  footer?: React.ReactNode;
}) {
  const insets = useSafeAreaInsets();

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <View className="flex-1 justify-end bg-black/40">
        <Pressable className="flex-1" onPress={onClose} />

        <View
          style={{ paddingBottom: insets.bottom + 16, maxHeight: '88%' }}
          className="rounded-t-[22px] bg-ios-bg px-4 pt-3"
        >
          {/* tay nắm kéo */}
          <View className="mb-3 h-[5px] w-9 self-center rounded-full bg-ios-quaternary" />

          <View className="mb-3 flex-row items-start gap-3">
            <View className="min-w-0 flex-1">
              <Text className="text-[22px] font-bold tracking-tight text-ios-label">{title}</Text>
              {!!description && (
                <Text className="mt-[6px] text-[14px] leading-[19px] text-ios-secondary">
                  {description}
                </Text>
              )}
            </View>
            <Pressable
              onPress={onClose}
              hitSlop={10}
              className="h-7 w-7 items-center justify-center rounded-full bg-ios-fill active:opacity-60"
            >
              <CloseIcon size={15} color={IOS_COLORS.secondary} />
            </Pressable>
          </View>

          <ScrollView
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
            contentContainerStyle={{ paddingBottom: 8 }}
          >
            {children}
          </ScrollView>

          {!!footer && <View className="mt-3">{footer}</View>}
        </View>
      </View>
    </Modal>
  );
}
