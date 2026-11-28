import { useEffect, useRef, useState } from 'react';
import type { Socket } from 'socket.io-client';
import {
  connectPaymentSocket,
  type PaymentUpdateEvent,
} from '../services/payment-socket.service';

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
