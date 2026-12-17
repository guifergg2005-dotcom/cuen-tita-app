import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';
import {
  pickWendyDailyNotification,
  WENDY_FG_NOTIFICATIONS,
  type WendyNotificationItem,
} from '@control-gastos/core';

let handlerConfigured = false;

export function ensureNotificationHandler(): void {
  if (handlerConfigured || Platform.OS === 'web') return;
  try {
    Notifications.setNotificationHandler({
      handleNotification: async () => ({
        shouldShowAlert: true,
        shouldShowBanner: true,
        shouldShowList: true,
        shouldPlaySound: true,
        shouldSetBadge: false,
      }),
    });
    handlerConfigured = true;
  } catch {
    // Safe fallback if running in restricted runtime
  }
}

export async function requestNativeNotificationPermission(): Promise<boolean> {
  if (Platform.OS === 'web') return false;
  ensureNotificationHandler();
  try {
    if (Platform.OS === 'android') {
      await Notifications.setNotificationChannelAsync('fg-wendy-vip', {
        name: 'Mensajes Exclusivos de F.G',
        importance: Notifications.AndroidImportance.HIGH,
        sound: 'default',
        vibrationPattern: [0, 220, 120, 220],
        lightColor: '#f472b6',
      });
    }
    const existing = await Notifications.getPermissionsAsync();
    if (existing.granted || existing.ios?.status === Notifications.IosAuthorizationStatus.PROVISIONAL) {
      return true;
    }
    const requested = await Notifications.requestPermissionsAsync();
    return Boolean(
      requested.granted ||
        requested.ios?.status === Notifications.IosAuthorizationStatus.PROVISIONAL
    );
  } catch {
    return false;
  }
}

export async function sendInstantLocalNotificationNative(
  title: string,
  body: string
): Promise<boolean> {
  const granted = await requestNativeNotificationPermission();
  if (!granted) return false;
  try {
    await Notifications.scheduleNotificationAsync({
      content: {
        title,
        body,
        sound: 'default',
      },
      trigger: null,
    });
    return true;
  } catch {
    return false;
  }
}

/**
 * Programa recordatorios diarios locales en iOS y Android para Wendy con los
 * mensajes personalizados de F.G y opcionalmente dispara el saludo inmediato.
 */
export async function scheduleWendyDailyNotificationNative(
  sendWelcomeNow = false
): Promise<boolean> {
  const granted = await requestNativeNotificationPermission();
  if (!granted) return false;

  try {
    await Notifications.cancelAllScheduledNotificationsAsync();

    const morningMsg = WENDY_FG_NOTIFICATIONS[0];
    const eveningMsg = WENDY_FG_NOTIFICATIONS[4] ?? pickWendyDailyNotification(20);

    await Notifications.scheduleNotificationAsync({
      content: {
        title: morningMsg.title,
        body: morningMsg.message,
        sound: 'default',
      },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.DAILY,
        hour: 9,
        minute: 0,
      },
    });

    await Notifications.scheduleNotificationAsync({
      content: {
        title: eveningMsg.title,
        body: eveningMsg.message,
        sound: 'default',
      },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.DAILY,
        hour: 20,
        minute: 0,
      },
    });

    if (sendWelcomeNow) {
      const currentMsg: WendyNotificationItem = WENDY_FG_NOTIFICATIONS[0];
      await Notifications.scheduleNotificationAsync({
        content: {
          title: currentMsg.title,
          body: currentMsg.message,
          sound: 'default',
        },
        trigger: null,
      });
    }

    return true;
  } catch {
    return false;
  }
}

export async function scheduleGeneralDailyReminderNative(userName: string): Promise<boolean> {
  const granted = await requestNativeNotificationPermission();
  if (!granted) return false;

  try {
    const firstName = (userName || 'Explorador').trim().split(/\s+/)[0];
    await Notifications.scheduleNotificationAsync({
      content: {
        title: `Cuen-tita · Hora de cuadrar cuentas ✨`,
        body: `Hola ${firstName}, anota tus gastos del día en 5 segundos para mantener tu racha activa 🔥`,
        sound: 'default',
      },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.DAILY,
        hour: 20,
        minute: 30,
      },
    });
    return true;
  } catch {
    return false;
  }
}
