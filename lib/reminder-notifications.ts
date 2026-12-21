import { Platform } from "react-native";
import * as Notifications from "expo-notifications";

import type { Reminder } from "@/lib/reminders";

const REMINDER_CHANNEL_ID = "nudge-reminders-v2";

export async function requestReminderPermission(): Promise<boolean> {
  if (Platform.OS === "web") return false;

  if (Platform.OS === "android") {
    await Notifications.setNotificationChannelAsync(REMINDER_CHANNEL_ID, {
      name: "Nudge reminders",
      description: "Repeat reminders you have created in Nudge.",
      importance: Notifications.AndroidImportance.HIGH,
      sound: "default",
      vibrationPattern: [0, 220, 140, 220],
      lightColor: "#146B66",
    });
  }

  const current = await Notifications.getPermissionsAsync();
  if (current.granted) return true;

  const requested = await Notifications.requestPermissionsAsync();
  return requested.granted;
}

export async function scheduleReminderNotification(reminder: Reminder): Promise<string | null> {
  if (Platform.OS === "web") return null;
  const hasPermission = await requestReminderPermission();
  if (!hasPermission) return null;

  return Notifications.scheduleNotificationAsync({
    content: {
      title: reminder.text,
      body: "A little nudge, right on time.",
      sound: "default",
      data: { reminderId: reminder.id },
    },
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL,
      seconds: reminder.intervalSeconds,
      repeats: true,
      channelId: REMINDER_CHANNEL_ID,
    },
  });
}

export async function cancelReminderNotification(notificationId?: string): Promise<void> {
  if (Platform.OS === "web" || !notificationId) return;
  await Notifications.cancelScheduledNotificationAsync(notificationId);
}
