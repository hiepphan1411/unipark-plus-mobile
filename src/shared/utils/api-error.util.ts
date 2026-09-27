import axios from 'axios';
import { translate } from '../../core/config/i18n';
import type { Language } from '../../core/config/i18n';

// ============================================================
// Quy về một chỗ duy nhất việc đọc thông báo lỗi từ response của NestJS.
// NestJS trả message có thể là chuỗi hoặc mảng chuỗi (lỗi class-validator).
// ============================================================

export function getApiErrorMessage(error: unknown, language: Language): string {
  if (axios.isAxiosError(error)) {
    if (!error.response) {
      return translate(language, 'errors.network');
    }

    if (error.response.status === 429) {
      return translate(language, 'errors.tooManyRequests');
    }

    const message = (error.response.data as { message?: string | string[] })
      ?.message;
    if (Array.isArray(message) && message.length > 0) {
      return message[0];
    }
    // Mã lỗi máy đọc từ BE -> câu theo ngôn ngữ app
    if (message === 'ACCOUNT_LOCKED') {
      return translate(language, 'errors.accountLocked');
    }
    if (typeof message === 'string' && message.trim()) {
      return message;
    }
  }

  if (error instanceof Error && error.message) {
    return error.message;
  }

  return translate(language, 'errors.unknown');
}

/** true khi Backend trả về đúng mã trạng thái cần xử lý riêng (vd 409 email đã đăng ký). */
export function isHttpStatus(error: unknown, status: number): boolean {
  return axios.isAxiosError(error) && error.response?.status === status;
}
