import React, { useEffect, useState } from 'react';
import { Image, View } from 'react-native';
import { useCurrentAvatarUri } from '../store/avatar.store';
import { useAuthStore } from '../store/auth.store';
import { Text } from './Text';

// ============================================================
// Avatar: ảnh đại diện nếu người dùng đã đặt, không thì chữ cái đầu trên nền màu nhấn nhạt.
// Dùng ở header, thẻ người dùng, danh sách tài khoản.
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
  uri,
  size = 30,
  ring = false,
}: {
  name?: string | null;
  /** Ảnh đại diện; trống hoặc tải lỗi thì hiện chữ cái đầu. */
  uri?: string | null;
  size?: number;
  /** Viền màu thẻ quanh avatar - dùng khi avatar đè lên ảnh bìa. */
  ring?: boolean;
}) {
  const [failed, setFailed] = useState(false);
  const fontSize = Math.round(size * 0.4);
  const ringWidth = ring ? Math.max(2, Math.round(size * 0.04)) : 0;

  // Đổi sang ảnh mới thì thử tải lại, không giữ trạng thái lỗi của ảnh cũ.
  useEffect(() => {
    setFailed(false);
  }, [uri]);

  const showImage = !!uri && !failed;

  // Nền nhạt cùng màu nhấn thay vì khối màu đặc: avatar là thông tin phụ, không nên
  // tranh chú ý với nút hành động chính.
  return (
    <View
      style={{ width: size, height: size, borderRadius: size / 2, borderWidth: ringWidth }}
      className={[
        'items-center justify-center overflow-hidden bg-ios-card',
        ring ? 'border-ios-card' : '',
      ].join(' ')}
    >
      {/* Lớp màu nhạt nằm trên nền thẻ đặc: avatar đặt trên ảnh nền không bị ảnh xuyên qua */}
      {!showImage && <View className="absolute inset-0 bg-primary/15" />}
      {showImage ? (
        <Image
          source={{ uri }}
          onError={() => setFailed(true)}
          style={{ width: '100%', height: '100%' }}
          resizeMode="cover"
          accessibilityIgnoresInvertColors
        />
      ) : (
        <Text style={{ fontSize }} className="font-semibold tracking-tight text-primary">
          {initialsOf(name)}
        </Text>
      )}
    </View>
  );
}

/** Avatar của chính người đang đăng nhập - tự lấy tên và ảnh đã lưu trên máy. */
export function UserAvatar({ size = 30, ring = false }: { size?: number; ring?: boolean }) {
  const user = useAuthStore((s) => s.user);
  const uri = useCurrentAvatarUri();

  return <Avatar name={user?.fullName || user?.email} uri={uri} size={size} ring={ring} />;
}
