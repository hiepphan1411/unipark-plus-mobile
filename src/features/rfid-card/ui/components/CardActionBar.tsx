import React from 'react';
import { View } from 'react-native';
import { useDisplaySizes, useTheme } from '../../../../core/config/theme';
import { PressableScale, Text } from '../../../../shared/ui';

export interface CardAction {
  key: string;
  label: string;
  icon: (color: string) => React.ReactNode;
  onPress: () => void;
  disabled?: boolean;
  destructive?: boolean;
}

// ============================================================
// Hàng nút tròn dưới thẻ như app ngân hàng (Khoá thẻ, Báo mất, Thẻ mới). Ô tròn dùng màu thẻ
// nhóm, chỉ icon mang màu nhấn - không tô màu nền từng nút.
// ============================================================
export function CardActionBar({ actions }: { actions: CardAction[] }) {
  const { palette, ios } = useTheme();
  const { component } = useDisplaySizes();
  const size = Math.round(56 * component);

  return (
    <View className="flex-row justify-around px-2">
      {actions.map((action) => {
        const color = action.disabled ? ios.tertiary : action.destructive ? ios.red : palette.primary;
        return (
          <PressableScale
            key={action.key}
            onPress={action.onPress}
            disabled={action.disabled}
            accessibilityRole="button"
            accessibilityLabel={action.label}
            accessibilityState={{ disabled: action.disabled }}
            className="flex-1 items-center"
          >
            <View
              style={{ width: size, height: size }}
              className="items-center justify-center rounded-full bg-ios-card"
            >
              {action.icon(color)}
            </View>
            <Text
              numberOfLines={1}
              className={[
                'mt-[7px] text-[13px] font-medium',
                action.disabled ? 'text-ios-tertiary' : 'text-ios-label',
              ].join(' ')}
            >
              {action.label}
            </Text>
          </PressableScale>
        );
      })}
    </View>
  );
}
