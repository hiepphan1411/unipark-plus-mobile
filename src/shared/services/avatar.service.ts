import { removeLocalImage, saveLocalImage } from './local-image.service';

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
