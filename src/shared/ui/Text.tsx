import React, { forwardRef } from 'react';
import { Text as NativeText, StyleSheet } from 'react-native';
import type { TextProps } from 'react-native';
import { cssInterop } from 'nativewind';
import { TITLE_FONT_SIZE } from '../../core/config/display-size';
import { useDisplaySizes } from '../../core/config/theme';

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
