import { File, Paths } from 'expo-file-system';
import { Asset, requestPermissionsAsync } from 'expo-media-library';
import type { SaveImageResult } from './media.service';

export type { SaveImageResult } from './media.service';

// ============================================================
// Lưu ảnh vào thư viện ảnh của máy (mã QR thanh toán để mở bằng app ngân hàng sau).
// Chỉ xin quyền GHI ảnh - app không cần đọc thư viện của người dùng.
// ============================================================

const DATA_URL = /^data:image\/(png|jpe?g);base64,(.+)$/;

export const mediaService = {
  async saveDataUrlImage(dataUrl: string, fileName: string): Promise<SaveImageResult> {
    const match = DATA_URL.exec(dataUrl);
    if (!match) {
      return 'failed';
    }

    const permission = await requestPermissionsAsync(true, ['photo']);
    if (!permission.granted) {
      return 'denied';
    }

    // Ghi tạm vào cache rồi đưa vào thư viện ảnh; thư viện giữ bản sao riêng nên xoá file tạm
    const file = new File(Paths.cache, `${fileName}.${match[1] === 'png' ? 'png' : 'jpg'}`);
    try {
      if (file.exists) {
        file.delete();
      }
      file.create();
      file.write(match[2], { encoding: 'base64' });
      await Asset.create(file.uri);
      return 'saved';
    } catch {
      return 'failed';
    } finally {
      try {
        if (file.exists) {
          file.delete();
        }
      } catch {
        // file tạm trong cache - hệ điều hành tự dọn nếu không xoá được
      }
    }
  },
};
