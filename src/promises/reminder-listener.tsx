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
      (tapped) => {
        if (!tapped) return;
        if ('promiseId' in tapped) {
          router.push({ pathname: '/promises/[id]', params: { id: tapped.promiseId } });
        } else if (tapped.nudge === 'checkin') router.push('/record');
        else if (tapped.nudge === 'hint') router.push('/hints');
        else router.dismissTo('/');
      },
      (error) => console.error('Could not answer the reminder', error)
    );
  }, [db, response]);

  return null;
}
