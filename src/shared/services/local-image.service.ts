import { Platform } from 'react-native';
import { Directory, File, Paths } from 'expo-file-system';

// ============================================================
// Chép ảnh người dùng vừa chọn vào thư mục tài liệu của app để giữ lâu dài - thư mục cache
// của image-picker có thể bị hệ điều hành dọn bất cứ lúc nào. Dùng cho ảnh đại diện và ảnh
// nền trang chủ tự tải lên.
// ============================================================

function extensionOf(uri: string): string {
  const match = /\.(jpe?g|png|webp|heic)$/i.exec(uri.split('?')[0] ?? '');
  return match ? match[1].toLowerCase() : 'jpg';
}

/** Lưu ảnh vào `folder`, trả về URI dùng hiển thị lâu dài. */
export async function saveLocalImage(
  folder: string,
  name: string,
  sourceUri: string
): Promise<string> {
  // Web không có hệ thống file của app - giữ nguyên URI (data/blob) image-picker trả về.
  if (Platform.OS === 'web') {
    return sourceUri;
  }

  const directory = new Directory(Paths.document, folder);
  directory.create({ intermediates: true, idempotent: true });

  // Tên file đổi theo thời điểm để <Image> không dùng lại bản cache của ảnh cũ.
  const safeName = name.replace(/[^a-zA-Z0-9_-]/g, '_');
  const target = new File(directory, `${safeName}-${Date.now()}.${extensionOf(sourceUri)}`);
  await new File(sourceUri).copy(target);
  return target.uri;
}

/** Xoá file ảnh cũ trên máy; lỗi (file đã mất) thì bỏ qua. */
export function removeLocalImage(uri: string): void {
  if (Platform.OS === 'web' || !uri.startsWith('file:')) {
    return;
  }
  try {
    const file = new File(uri);
    if (file.exists) {
      file.delete();
    }
  } catch {
    // File đã bị xoá từ trước - không có gì phải dọn.
  }
}
