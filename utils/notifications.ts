import AsyncStorage from '@react-native-async-storage/async-storage';

const NOTIFICATIONS_KEY = '@notifications';

export type Notification = {
  id: string;
  title: string;
  message: string;
  timestamp: string;
};


export const addNotification = async (title: string, message: string) => {
  try {
    const existing = await AsyncStorage.getItem('notifications');
    const current = existing ? JSON.parse(existing) : [];

    const newNotification = {
      title,
      message,
      timestamp: new Date().toLocaleString(),
    };

    const updated = [newNotification, ...current];
    await AsyncStorage.setItem('notifications', JSON.stringify(updated));
  } catch (err) {
    console.error('Failed to add notification:', err);
  }
};

export const getNotifications = async (): Promise<Notification[]> => {
  const json = await AsyncStorage.getItem(NOTIFICATIONS_KEY);
  return json ? JSON.parse(json) : [];
};

export const clearNotifications = async () => {
  await AsyncStorage.removeItem(NOTIFICATIONS_KEY);
};
