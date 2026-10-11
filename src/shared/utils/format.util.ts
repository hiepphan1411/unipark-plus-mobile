// ============================================================
// Định dạng & kiểm tra dữ liệu nhập dùng chung giữa các màn hình.
// ============================================================

export const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
export const MIN_PASSWORD_LENGTH = 8;

export function isValidEmail(email: string): boolean {
  return EMAIL_PATTERN.test(email.trim());
}

export function isValidPassword(password: string): boolean {
  return password.length >= MIN_PASSWORD_LENGTH;
}

/** Biển số Việt Nam: hỗ trợ cả xe máy và ô tô (29-Y3036.58, 29-Y3-036.58, 59F1-987.65, 30A-123.45...). */
export function isValidPlate(plate: string): boolean {
  const cleaned = plate.trim().toUpperCase().replace(/\s+/g, '');
  return (
    /^[0-9]{2}-?[A-Z]{1,2}[0-9]?-?[0-9]{3,4}\.?[0-9]{2}$/.test(cleaned) ||
    /^[0-9]{2}[A-Z]{1,2}-?[0-9]{4,5}$/.test(cleaned)
  );
}

/** Người dùng gõ '17052004' -> hiển thị '17/05/2004' ngay trong lúc gõ. */
export function formatBirthDateInput(raw: string): string {
  const digits = raw.replace(/\D/g, '').slice(0, 8);
  const day = digits.slice(0, 2);
  const month = digits.slice(2, 4);
  const year = digits.slice(4, 8);

  return [day, month, year].filter(Boolean).join('/');
}

/** '17/05/2004' -> '2004-05-17' (định dạng Backend nhận). Trả null nếu ngày không hợp lệ. */
export function birthDateToIso(displayValue: string): string | null {
  const match = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(displayValue.trim());
  if (!match) {
    return null;
  }

  const [, day, month, year] = match;
  const date = new Date(`${year}-${month}-${day}T00:00:00`);
  const isRealDate =
    date.getFullYear() === Number(year) &&
    date.getMonth() + 1 === Number(month) &&
    date.getDate() === Number(day);

  if (!isRealDate || date > new Date()) {
    return null;
  }

  // Chặn năm sinh phi lý (dưới 10 tuổi hoặc trên 100 tuổi).
  const age = new Date().getFullYear() - Number(year);
  if (age < 10 || age > 100) {
    return null;
  }

  return `${year}-${month}-${day}`;
}

/** '2004-05-17' -> '17/05/2004' để hiển thị lại khi quay về bước trước. */
export function isoToBirthDate(iso: string | null): string {
  if (!iso) {
    return '';
  }
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
  return match ? `${match[3]}/${match[2]}/${match[1]}` : '';
}

/** 135 phút -> '2 giờ 15 phút', 120 phút -> '2 giờ' (bỏ phần "0 phút" thừa). */
export function formatDuration(
  minutes: number,
  labels: { hour: string; minute: string }
): string {
  const hours = Math.floor(minutes / 60);
  const remaining = minutes % 60;
  if (hours === 0) {
    return `${remaining} ${labels.minute}`;
  }
  if (remaining === 0) {
    return `${hours} ${labels.hour}`;
  }
  return `${hours} ${labels.hour} ${remaining} ${labels.minute}`;
}

/** Giờ:phút:giây của một mốc thời gian ISO. */
export function formatClockTime(iso: string): string {
  const date = new Date(iso);
  return date.toLocaleTimeString('vi-VN', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
  });
}
