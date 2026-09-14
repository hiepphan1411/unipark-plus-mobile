import React from 'react';
import { Text, View } from 'react-native';
import { useTheme } from '../../core/config/theme';

// ============================================================
// Avatar chữ cái đầu – dùng ở header, thẻ người dùng, danh sách tài khoản.
// ============================================================

/** "Nguyễn Văn An" -> "NA"; "an.nguyen@iuh.edu.vn" -> "AN". */
export function initialsOf(nameOrEmail?: string | null): string {
  if (!nameOrEmail) {
    return 'U';
  }
  const source = nameOrEmail.includes('@')
    ? nameOrEmail.split('@')[0].replace(/[._-]+/g, ' ')
    : nameOrEmail;

  const words = source.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) {
    return 'U';
  }
  if (words.length === 1) {
    return words[0].slice(0, 2).toUpperCase();
  }
  return (words[0][0] + words[words.length - 1][0]).toUpperCase();
}

export function Avatar({
  name,
  size = 30,
  onDark,
}: {
  name?: string | null;
  size?: number;
  onDark?: boolean;
}) {
  const { isGlass } = useTheme();
  const dark = onDark ?? isGlass;
  const fontSize = Math.round(size * 0.4);

  return (
    <View
      style={{ width: size, height: size, borderRadius: size / 2 }}
      className={[
        'items-center justify-center',
        dark ? 'border-[0.5px] border-white/35 bg-white/[0.18]' : 'bg-primary',
      ].join(' ')}
    >
      <Text
        style={{ fontSize }}
        className={[
          'font-semibold tracking-tight',
          dark ? 'text-white' : 'text-on-primary',
        ].join(' ')}
      >
        {initialsOf(name)}
      </Text>
    </View>
  );
}
