import { useState, useEffect, useRef } from 'react';
import * as Device from 'expo-device';
import * as Notifications from 'expo-notifications';
import Constants from 'expo-constants';
import { Platform } from 'react-native';
import { showAlert } from '../../../shared/ui';

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: true,
    shouldShowBanner: true,
    shouldShowList: true,
  }),
});

export function usePushNotifications() {
  const [expoPushToken, setExpoPushToken] = useState<string | undefined>();
  const [notification, setNotification] = useState<Notifications.Notification | undefined>();
  const notificationListener = useRef<Notifications.Subscription | undefined>(undefined);

  async function registerForPushNotificationsAsync() {
    let token;

    if (Platform.OS === 'android') {
      await Notifications.setNotificationChannelAsync('default', {
        name: 'default',
        importance: Notifications.AndroidImportance.MAX,
        vibrationPattern: [0, 250, 250, 250],
        lightColor: '#FF231F7C',
      });
    }

    // Trên Android, máy ảo (có Google Play) vẫn nhận được FCM token.
    // Vì thế ta chỉ check Device.isDevice khắt khe trên iOS.
    if (Device.isDevice || Platform.OS === 'android') {
      const { status: existingStatus } = await Notifications.getPermissionsAsync();
      let finalStatus = existingStatus;
      if (existingStatus !== 'granted') {
        const { status } = await Notifications.requestPermissionsAsync();
        finalStatus = status;
      }
      if (finalStatus !== 'granted') {
        console.log('Failed to get push token for push notification!');
        // Tùy chọn: showAlert('Quyền thông báo bị từ chối');
        return;
      }

      try {
        token = (await Notifications.getDevicePushTokenAsync()).data;
        console.log('FCM Token:', token);
      } catch (e: any) {
        console.error('Lỗi khi lấy FCM token:', e);
        showAlert('Lỗi FCM Token', e?.message || 'Không thể lấy token', undefined, { tone: 'danger' });
      }
    } else {
      console.log('Must use physical device for Push Notifications on iOS');
    }

    return token;
  }

  useEffect(() => {
    registerForPushNotificationsAsync().then((token) => setExpoPushToken(token));

    notificationListener.current = Notifications.addNotificationReceivedListener((notification) => {
      setNotification(notification);
    });

    // Chạm vào thông báo được xử lý ở useNotificationNavigation (cả lúc app đang tắt hẳn)

    return () => {
      if (notificationListener.current) {
        notificationListener.current.remove();
      }
    };
  }, []);

  return {
    expoPushToken,
    notification,
  };
}
