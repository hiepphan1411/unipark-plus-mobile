import { Platform } from 'react-native';

// ============================================================
// Mở app ngân hàng để chuyển khoản theo mã QR - dùng chuẩn deeplink chung của VietQR
// (dl.vietqr.io): app hỗ trợ "autofill" mở thẳng màn chuyển tiền với số tài khoản, số tiền và
// nội dung đã điền sẵn; app khác chỉ mở lên, khách chọn ảnh QR đã lưu để quét.
// Danh sách app (tên, logo, độ phổ biến) lấy từ API công khai của VietQR theo nền tảng, lỗi mạng
// thì dùng danh sách dự phòng các ngân hàng phổ biến.
// ============================================================

export interface BankApp {
  id: string;
  name: string;
  bankName: string;
  logo: string | null;
  deeplink: string;
  /** App điền sẵn thông tin chuyển khoản khi mở bằng deeplink. */
  autofill: boolean;
}

export interface BankTransfer {
  accountNumber: string;
  bankBin: string;
  amount: number;
  content: string;
}

const ENDPOINT =
  Platform.OS === 'ios'
    ? 'https://api.vietqr.io/v2/ios-app-deeplinks'
    : 'https://api.vietqr.io/v2/android-app-deeplinks';

const FALLBACK: [string, string, string][] = [
  ['mb', 'MB Bank', 'Ngân hàng TMCP Quân đội'],
  ['vcb', 'Vietcombank', 'Ngân hàng TMCP Ngoại Thương Việt Nam'],
  ['tcb', 'Techcombank Mobile', 'Ngân hàng TMCP Kỹ thương Việt Nam'],
  ['bidv', 'BIDV SmartBanking', 'Ngân hàng TMCP Đầu tư và Phát triển Việt Nam'],
  ['icb', 'VietinBank iPay', 'Ngân hàng TMCP Công thương Việt Nam'],
  ['vpb', 'VPBank NEO', 'Ngân hàng TMCP Việt Nam Thịnh Vượng'],
  ['acb', 'ACB One', 'Ngân hàng TMCP Á Châu'],
  ['ocb', 'OCB OMNI', 'Ngân hàng TMCP Phương Đông'],
  ['vib-2', 'MyVIB 2.0', 'Ngân hàng TMCP Quốc tế Việt Nam'],
  ['shb', 'SHB SAHA', 'Ngân hàng TMCP Sài Gòn - Hà Nội'],
];

const FALLBACK_APPS: BankApp[] = FALLBACK.map(([id, name, bankName]) => ({
  id,
  name,
  bankName,
  logo: null,
  deeplink: `https://dl.vietqr.io/pay?app=${id}`,
  autofill: false,
}));

interface VietQrApp {
  appId?: string;
  appName?: string;
  bankName?: string;
  appLogo?: string;
  deeplink?: string;
  autofill?: number | boolean;
  monthlyInstall?: number;
}

let cached: BankApp[] | null = null;

/** Tên trên App Store có ký tự định hướng (U+200E) ở đầu - bỏ đi cho hiển thị và tìm kiếm. */
function clean(text: string | undefined): string {
  return (text ?? '').replace(/[‎‏]/g, '').trim();
}

export async function loadBankApps(): Promise<BankApp[]> {
  if (cached) {
    return cached;
  }
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 8000);
  try {
    const res = await fetch(ENDPOINT, { signal: controller.signal });
    const json = (await res.json()) as { apps?: VietQrApp[] };
    const apps = (json.apps ?? [])
      .filter((app) => app.appId && app.deeplink)
      .sort((a, b) => (b.monthlyInstall ?? 0) - (a.monthlyInstall ?? 0))
      .map<BankApp>((app) => ({
        id: app.appId as string,
        name: clean(app.appName),
        bankName: clean(app.bankName),
        logo: app.appLogo || null,
        deeplink: app.deeplink as string,
        autofill: !!app.autofill,
      }));
    cached = apps.length > 0 ? apps : FALLBACK_APPS;
  } catch {
    // Không lưu cache bản dự phòng - lần sau có mạng thì lấy lại danh sách đầy đủ
    return FALLBACK_APPS;
  } finally {
    clearTimeout(timer);
  }
  return cached;
}

/** Deeplink mở app kèm thông tin chuyển khoản: ba = số tài khoản@BIN, am = số tiền, tn = nội dung. */
export function bankAppLink(app: BankApp, transfer: BankTransfer): string {
  const joiner = app.deeplink.includes('?') ? '&' : '?';
  return (
    `${app.deeplink}${joiner}ba=${encodeURIComponent(`${transfer.accountNumber}@${transfer.bankBin}`)}` +
    `&am=${Math.round(transfer.amount)}&tn=${encodeURIComponent(transfer.content)}`
  );
}

/** Không phân biệt dấu khi tìm: "vietin" khớp "VietinBank", "quan doi" khớp "Quân đội". */
export function normalizeSearch(text: string): string {
  return text
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .toLowerCase();
}

/** Tên ngắn của ngân hàng theo mã BIN (Napas) - hiển thị dòng "Ngân hàng" của mã QR. */
const BANK_BY_BIN: Record<string, string> = {
  '970422': 'MB Bank',
  '970436': 'Vietcombank',
  '970407': 'Techcombank',
  '970418': 'BIDV',
  '970415': 'VietinBank',
  '970432': 'VPBank',
  '970416': 'ACB',
  '970423': 'TPBank',
  '970405': 'Agribank',
  '970403': 'Sacombank',
  '970448': 'OCB',
  '970441': 'VIB',
  '970443': 'SHB',
  '970437': 'HDBank',
  '970426': 'MSB',
  '546034': 'CAKE by VPBank',
  '963388': 'Timo',
};

export function bankNameFromBin(bin: string): string {
  return BANK_BY_BIN[bin] ?? bin;
}
