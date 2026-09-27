import { io, Socket } from 'socket.io-client';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { getActiveBaseUrl } from '../constants/api.constants';
import { ACCESS_TOKEN_KEY } from './http.service';

export interface PaymentUpdateTransaction {
  id: number;
  walletId: number;
  amount: string;
  type: 'TOPUP' | 'PARKING_FEE' | 'PACKAGE_PURCHASE' | 'REFUND';
  status: 'PENDING' | 'SUCCESS' | 'FAILED';
  referenceCode: string | null;
}

export interface PaymentUpdateEvent {
  balance: string;
  transaction: PaymentUpdateTransaction;
}

// ============================================================
// Kết nối WebSocket /ws/wallet (BE: payment/feature/wallet.gateway.ts) - báo realtime ngay khi
// webhook SePay ghi nhận 1 giao dịch BẤT KỲ (nạp ví, trả nợ phí gửi xe, mua gói...) cho đúng user
// đang đăng nhập. Xác thực bằng access token qua handshake.auth.token, giống hệt REST. Đây là
// cơ chế xác nhận thanh toán DÙNG CHUNG cho mọi màn hình chờ SePay (WalletScreen,
// ParkingHistoryScreen) - không tạo riêng cơ chế khác nhau cho từng màn để dễ kiểm soát khi có
// lỗi. Mô phỏng đúng pattern gate-monitor.service.ts bên unipark-plus-web.
// ============================================================
export async function connectPaymentSocket(
  onUpdate: (event: PaymentUpdateEvent) => void
): Promise<Socket> {
  const token = await AsyncStorage.getItem(ACCESS_TOKEN_KEY);
  const socket = io(`${getActiveBaseUrl()}/ws/wallet`, {
    auth: { token },
    transports: ['websocket'],
  });
  socket.on('wallet:update', onUpdate);
  return socket;
}
