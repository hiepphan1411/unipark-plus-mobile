// ============================================================
// Bản web: trình duyệt không có thư viện ảnh - tải ảnh về máy dưới dạng file. Bản điện thoại
// nằm ở media.service.native.ts (Metro tự chọn theo nền tảng).
// ============================================================

/** saved: đã lưu. denied: người dùng từ chối quyền ảnh. failed: ảnh hỏng / lỗi ghi. */
export type SaveImageResult = 'saved' | 'denied' | 'failed';

export const mediaService = {
  /** Lưu ảnh dạng data URL (vd mã QR thanh toán) vào thư viện ảnh / thư mục tải về. */
  async saveDataUrlImage(dataUrl: string, fileName: string): Promise<SaveImageResult> {
    try {
      const link = document.createElement('a');
      link.href = dataUrl;
      link.download = `${fileName}.png`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      return 'saved';
    } catch {
      return 'failed';
    }
  },
};
