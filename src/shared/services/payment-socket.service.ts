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
