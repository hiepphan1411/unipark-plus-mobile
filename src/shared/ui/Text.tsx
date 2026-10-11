import React, { forwardRef } from 'react';
import { Text as NativeText, StyleSheet } from 'react-native';
import type { TextProps } from 'react-native';
import { cssInterop } from 'nativewind';
import { TITLE_FONT_SIZE } from '../../core/config/display-size';
import { useDisplaySizes } from '../../core/config/theme';

// ============================================================
// Text của toàn app: giống hệt Text của React Native nhưng nhân cỡ chữ theo "Cỡ hiển thị"
// trong Cài đặt - chữ từ TITLE_FONT_SIZE trở lên theo hệ số tiêu đề, nhỏ hơn theo hệ số nội
// dung, lineHeight nhân theo cùng hệ số để dòng không bị chồng.
//
// Màn hình import Text từ '@shared/ui', KHÔNG import từ 'react-native' - nếu không chữ của màn
// đó sẽ đứng yên khi người dùng đổi cỡ.
//
// Đăng ký cssInterop để NativeWind đổi className thành `style` TRƯỚC khi vào component, nhờ vậy
// đọc được cỡ chữ của `text-[15px]`. (Trên web NativeWind giữ nguyên className cho CSS nên bản
// web không đổi cỡ chữ - cài đặt này dành cho app di động.)
// ============================================================

export const Text = forwardRef<NativeText, TextProps>(function Text({ style, ...props }, ref) {
  const { title, body } = useDisplaySizes();

  if (title === 1 && body === 1) {
    return <NativeText ref={ref} style={style} {...props} />;
  }

  const flat = StyleSheet.flatten(style);
  const fontSize = flat?.fontSize;
  // Text lồng không đặt cỡ chữ sẽ kế thừa cỡ (đã nhân) của Text cha - không nhân lần nữa.
  if (!fontSize) {
    return <NativeText ref={ref} style={style} {...props} />;
  }

  const factor = fontSize >= TITLE_FONT_SIZE ? title : body;
  const scaled = {
    fontSize: fontSize * factor,
    ...(typeof flat.lineHeight === 'number' ? { lineHeight: flat.lineHeight * factor } : null),
  };

  return <NativeText ref={ref} style={[style, scaled]} {...props} />;
});

cssInterop(Text, { className: 'style' });
