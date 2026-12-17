import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';
import {
  buildDailyPopupSchedule,
  buildStreakIncentiveCopy,
  WENDY_FG_NOTIFICATIONS,
  type AssistantTone,
} from '@control-gastos/core';

export const ANDROID_CHANNEL_RACHA = 'cuentita-racha-popup';
export const ANDROID_CHANNEL_WENDY = 'fg-wendy-vip';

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
        shouldSetBadge: true,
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
      await Notifications.setNotificationChannelAsync(ANDROID_CHANNEL_RACHA, {
        name: 'Racha y Control de Gastos (Pop-up)',
        description: 'Recordatorios importantes para registrar ingresos, egresos y cuidar tu racha diaria.',
        importance: Notifications.AndroidImportance.MAX,
        sound: 'default',
        enableVibrate: true,
        vibrationPattern: [0, 220, 120, 260],
        lightColor: '#f5c451',
        lockscreenVisibility: Notifications.AndroidNotificationVisibility.PUBLIC,
        bypassDnd: false,
      });

      await Notifications.setNotificationChannelAsync(ANDROID_CHANNEL_WENDY, {
        name: 'Mensajes Exclusivos de F.G',
        description: 'Notificaciones especiales y recordatorios con cariño para Wendy.',
        importance: Notifications.AndroidImportance.MAX,
        sound: 'default',
        enableVibrate: true,
        vibrationPattern: [0, 220, 120, 220],
        lightColor: '#f472b6',
        lockscreenVisibility: Notifications.AndroidNotificationVisibility.PUBLIC,
        bypassDnd: false,
      });
    }

    const existing = await Notifications.getPermissionsAsync();
    if (
      existing.granted ||
      existing.ios?.status === Notifications.IosAuthorizationStatus.PROVISIONAL
    ) {
      return true;
    }

    const requested = await Notifications.requestPermissionsAsync({
      ios: {
        allowAlert: true,
        allowBadge: true,
        allowSound: true,
      },
    });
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
  body: string,
  channel: 'racha' | 'wendy' = 'racha'
): Promise<boolean> {
  const granted = await requestNativeNotificationPermission();
  if (!granted) return false;
  const channelId = channel === 'wendy' ? ANDROID_CHANNEL_WENDY : ANDROID_CHANNEL_RACHA;
  try {
    await Notifications.scheduleNotificationAsync({
      content: {
        title,
        body,
        sound: 'default',
        priority: Notifications.AndroidNotificationPriority.MAX,
      },
      trigger:
        Platform.OS === 'android'
          ? {
              type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL,
              seconds: 1,
              channelId,
            }
          : null,
    });
    return true;
  } catch {
    return false;
  }
}

/**
 * Programa los 3 recordatorios pop-up diarios inteligentes (09:00, 14:30 y 20:30)
 * adaptados a la racha real, el tono elegido y el perfil del usuario.
 */
export async function scheduleSmartStreakRemindersNative(params: {
  userName: string;
  streakDays: number;
  tone: AssistantTone;
  isWendyVip: boolean;
  sendWelcomeNow?: boolean;
}): Promise<boolean> {
  const granted = await requestNativeNotificationPermission();
  if (!granted) return false;

  try {
    await Notifications.cancelAllScheduledNotificationsAsync();

    const slots = buildDailyPopupSchedule({
      name: params.userName,
      streakDays: params.streakDays,
      tone: params.tone,
      isWendyVip: params.isWendyVip,
    });

    for (const slot of slots) {
      const channelId =
        slot.channel === 'wendy' ? ANDROID_CHANNEL_WENDY : ANDROID_CHANNEL_RACHA;
      await Notifications.scheduleNotificationAsync({
        content: {
          title: slot.title,
          body: slot.body,
          sound: 'default',
          priority: Notifications.AndroidNotificationPriority.MAX,
        },
        trigger: {
          type: Notifications.SchedulableTriggerInputTypes.DAILY,
          hour: slot.hour,
          minute: slot.minute,
          ...(Platform.OS === 'android' ? { channelId } : {}),
        },
      });
    }

    if (params.sendWelcomeNow) {
      if (params.isWendyVip) {
        const msg = WENDY_FG_NOTIFICATIONS[0];
        await sendInstantLocalNotificationNative(msg.title, msg.message, 'wendy');
      } else {
        const copy = buildStreakIncentiveCopy({
          name: params.userName,
          streakDays: params.streakDays,
          hasLoggedToday: params.streakDays > 0,
          tone: params.tone,
          isWendyVip: false,
        });
        await sendInstantLocalNotificationNative(
          `${copy.emoji} Cuen-tita · ${copy.badge}`,
          copy.subtext,
          'racha'
        );
      }
    }

    return true;
  } catch {
    return false;
  }
}

export async function scheduleWendyDailyNotificationNative(
  sendWelcomeNow = false
): Promise<boolean> {
  return scheduleSmartStreakRemindersNative({
    userName: 'Wendy',
    streakDays: 0,
    tone: 'carino',
    isWendyVip: true,
    sendWelcomeNow,
  });
}

export async function scheduleGeneralDailyReminderNative(
  userName: string,
  streakDays = 0,
  tone: AssistantTone = 'pana'
): Promise<boolean> {
  return scheduleSmartStreakRemindersNative({
    userName,
    streakDays,
    tone,
    isWendyVip: false,
    sendWelcomeNow: true,
  });
}
