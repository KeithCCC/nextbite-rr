import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';

const CHANNEL_ID = 'fasting-default';

export async function ensurePermissions() {
  const { status } = await Notifications.getPermissionsAsync();
  if (status !== 'granted') {
    await Notifications.requestPermissionsAsync();
  }
  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync(CHANNEL_ID, {
      name: 'Fasting',
      importance: Notifications.AndroidImportance.DEFAULT,
    });
  }
}

let currentNotificationId: string | undefined;

export async function scheduleEndNotification(date: Date) {
  try {
    if (currentNotificationId) {
      await Notifications.cancelScheduledNotificationAsync(currentNotificationId);
      currentNotificationId = undefined;
    }
    currentNotificationId = await Notifications.scheduleNotificationAsync({
      content: { title: 'Fasting complete', body: 'Your fasting session has completed.' },
      trigger: date,
    });
  } catch {}
}

export async function cancelEndNotification() {
  if (currentNotificationId) {
    await Notifications.cancelScheduledNotificationAsync(currentNotificationId);
    currentNotificationId = undefined;
  }
}
