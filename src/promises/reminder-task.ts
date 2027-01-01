import * as Notifications from 'expo-notifications';
import { openDatabaseAsync } from 'expo-sqlite';
import * as TaskManager from 'expo-task-manager';

import { DATABASE_NAME, migrate } from '@/db/migrate';

import { handleResponse } from './reminders';

const TASK = 'promise-reminder-action';

/** Android runs this when Done or Snooze is pressed while Heedwell is closed. */
TaskManager.defineTask<Notifications.NotificationTaskPayload>(TASK, async ({ data }) => {
  if (!data || !('actionIdentifier' in data)) return;
  const db = await openDatabaseAsync(DATABASE_NAME);
  await migrate(db);
  await handleResponse(db, data as Notifications.NotificationResponse);
});

Notifications.registerTaskAsync(TASK).catch((error) =>
  console.warn('Could not register the reminder buttons', error)
);
