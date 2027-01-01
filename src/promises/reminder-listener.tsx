import * as Notifications from 'expo-notifications';
import { router } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useEffect } from 'react';

import { handleResponse } from './reminders';

/** Answers reminders tapped while the app is running, and the one that opened it. */
export function ReminderListener() {
  const db = useSQLiteContext();
  const response = Notifications.useLastNotificationResponse();

  useEffect(() => {
    if (!response) return;
    Notifications.clearLastNotificationResponse();
    handleResponse(db, response).then(
      (promiseId) => {
        if (promiseId) router.push({ pathname: '/promises/[id]', params: { id: promiseId } });
      },
      (error) => console.error('Could not answer the reminder', error)
    );
  }, [db, response]);

  return null;
}
