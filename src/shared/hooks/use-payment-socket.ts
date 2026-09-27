import { useEffect, useRef, useState } from 'react';
import type { Socket } from 'socket.io-client';
import {
  connectPaymentSocket,
  type PaymentUpdateEvent,
} from '../services/payment-socket.service';

// ============================================================
// usePaymentSocket Hook - mở kết nối WebSocket /ws/wallet khi `active=true` (1 màn nào đó đang
// hiện Sheet chờ SePay xác nhận chuyển khoản - nạp ví, trả nợ phí gửi xe, mua gói...), đóng khi
// `active=false` hoặc unmount. Trả về sự kiện wallet:update gần nhất để màn hình tự đối chiếu
// referenceCode và tự chuyển trạng thái "đã thanh toán" - dùng CHUNG 1 cơ chế cho mọi luồng
// thanh toán trên mobile thay vì mỗi màn tự polling riêng, để dễ kiểm soát khi có lỗi.
//
// Giới hạn đã biết: chỉ hoạt động khi app còn foreground/background (JS runtime chưa bị hệ điều
// hành kill hẳn). Trường hợp app bị kill khi đang chờ thanh toán vẫn cần tự mở lại app + kéo làm
// mới tay - cần push notification (FCM, đã có hạ tầng backend nhưng chưa nối luồng SePay) mới
// giải quyết được, ngoài phạm vi hiện tại.
// ============================================================
export function usePaymentSocket(active: boolean) {
  const [latestEvent, setLatestEvent] = useState<PaymentUpdateEvent | null>(null);
  const socketRef = useRef<Socket | null>(null);

  useEffect(() => {
    if (!active) {
      return;
    }

    let cancelled = false;
    connectPaymentSocket((event) => setLatestEvent(event)).then((socket) => {
      if (cancelled) {
        socket.disconnect();
        return;
      }
      socketRef.current = socket;
    });

    return () => {
      cancelled = true;
      socketRef.current?.disconnect();
      socketRef.current = null;
    };
  }, [active]);

  return { latestEvent };
}
