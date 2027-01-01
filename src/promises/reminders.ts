import * as Notifications from 'expo-notifications';
import { AndroidImportance } from 'expo-notifications';
import { Platform } from 'react-native';

import type { Database } from '@/db/migrate';
import { dataChanged } from '@/db/use-live';

import { planReminders } from './plan-reminders';
import { readReminderData } from './reminder-data';
import { completePromise, openPromises, snoozePromise } from './store';

const CHANNEL = 'promises';
const DONE = 'done';
const SNOOZE = 'snooze';

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldPlaySound: true,
    shouldSetBadge: false,
    shouldShowBanner: true,
    shouldShowList: true,
  }),
});

async function prepare() {
  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync(CHANNEL, {
      name: 'Promise reminders',
      importance: AndroidImportance.HIGH,
    });
  }
  const quietly = { opensAppToForeground: false };
  await Notifications.setNotificationCategoryAsync('promise', [
    { identifier: DONE, buttonTitle: 'Done', options: quietly },
    { identifier: SNOOZE, buttonTitle: 'Snooze 1 hour', options: quietly },
  ]);
}

let queue: Promise<unknown> = Promise.resolve();

/** Brings the phone's schedule in line with the saved promises. Runs one at a time. */
export function syncReminders(db: Database): Promise<void> {
  const result = queue.then(async () => {
    await prepare();
    const scheduled = await Notifications.getAllScheduledNotificationsAsync();
    const plan = planReminders(
      await openPromises(db),
      scheduled.map((request) => request.identifier),
      Date.now()
    );
    for (const identifier of plan.cancel) {
      await Notifications.cancelScheduledNotificationAsync(identifier);
    }
    for (const { identifier, title, body, category, data } of plan.schedule) {
      await Notifications.scheduleNotificationAsync({
        identifier,
        content: { title, body, data, sound: true, categoryIdentifier: category },
        trigger: {
          type: Notifications.SchedulableTriggerInputTypes.DATE,
          date: data.remindAt,
          channelId: CHANNEL,
        },
      });
    }
  });
  queue = result.catch((error) => console.error('Could not update the reminders', error));
  return queue as Promise<void>;
}

/** Clears a delivered reminder once its promise has been dealt with in the app. */
export async function clearDelivered(promiseId: number) {
  const shown = await Notifications.getPresentedNotificationsAsync();
  for (const { request } of shown) {
    if (request.content.data?.promiseId === promiseId) {
      await Notifications.dismissNotificationAsync(request.identifier);
    }
  }
}

export async function remindersAllowed() {
  return (await Notifications.getPermissionsAsync()).granted;
}

/** Asks only if the person has not answered before. */
export async function askForReminders() {
  await prepare(); // Android shows the question only once a channel exists.
  const current = await Notifications.getPermissionsAsync();
  if (current.granted || !current.canAskAgain) return current.granted;
  return (await Notifications.requestPermissionsAsync()).granted;
}

/**
 * Carries out Done or Snooze. Returns the promise to open if the reminder itself
 * was tapped. Safe to call twice for the same tap.
 */
export async function handleResponse(
  db: Database,
  response: Notifications.NotificationResponse
): Promise<number | null> {
  const { identifier, content } = response.notification.request;
  const data = readReminderData(content);
  if (!data) return null;
  const { promiseId, remindAt } = data;

  if (response.actionIdentifier === DONE) await completePromise(db, promiseId);
  else if (response.actionIdentifier === SNOOZE) await snoozePromise(db, promiseId, remindAt);
  else return promiseId;

  await syncReminders(db);
  await Notifications.dismissNotificationAsync(identifier);
  dataChanged();
  return null;
}
