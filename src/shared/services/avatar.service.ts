import { removeLocalImage, saveLocalImage } from './local-image.service';

// ============================================================
// Lưu ảnh đại diện. Hiện CHỈ lưu trên máy (local-image.service.ts).
//
// TODO(S3): Backend chưa có endpoint ảnh đại diện. Khi tích hợp S3 thì `save` đổi thành:
// xin presigned URL từ Backend -> PUT ảnh lên S3 -> trả về URL công khai để lưu vào hồ sơ
// người dùng; `remove` gọi API xoá. Màn hình chỉ dùng hai hàm này nên không phải sửa gì.
// ============================================================

const AVATAR_FOLDER = 'avatars';

export const avatarService = {
  /** Lưu ảnh vừa chọn cho `userKey`, trả về URI dùng hiển thị lâu dài. */
  save(userKey: string, sourceUri: string): Promise<string> {
    return saveLocalImage(AVATAR_FOLDER, userKey, sourceUri);
  },

  remove(uri: string): void {
    removeLocalImage(uri);
  },
};
