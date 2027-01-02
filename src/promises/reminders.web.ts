import type { Database } from '@/db/migrate';

/** The browser preview has no reminders. */
export const syncReminders = async (_db: Database) => {};
export const clearDelivered = async (_promiseId: number) => {};
export const clearReminders = async () => {};
export const remindersAllowed = async () => true;
export const askForReminders = async () => true;
