import { mustChoose, type PromiseItem } from './store';

/** iOS keeps only the 64 soonest. A few are left for later features. */
export const MAX_REMINDERS = 50;

export type Reminder = {
  identifier: string;
  title: string;
  body: string;
  /** Reminders with buttons use the category. After two snoozes there are none. */
  category?: 'promise';
  data: { promiseId: number; remindAt: number };
};

const identifierFor = (promise: PromiseItem) => `promise-${promise.id}-${promise.remindAt}`;

/** Compares what the phone has scheduled with what it should have. */
export function planReminders(
  promises: readonly PromiseItem[],
  scheduled: readonly string[],
  now: number
): { cancel: string[]; schedule: Reminder[] } {
  const wanted = promises
    .filter((promise) => promise.status === 'open' && promise.remindAt > now)
    .sort((a, b) => a.remindAt - b.remindAt)
    .slice(0, MAX_REMINDERS)
    .map((promise): Reminder => ({
      identifier: identifierFor(promise),
      title: promise.title,
      data: { promiseId: promise.id, remindAt: promise.remindAt },
      ...(mustChoose(promise)
        ? { body: 'Do it now, pick a new date or drop it?' }
        : { body: 'You said you’d do this.', category: 'promise' }),
    }));
  const identifiers = new Set(wanted.map((reminder) => reminder.identifier));
  return {
    cancel: scheduled.filter((id) => id.startsWith('promise-') && !identifiers.has(id)),
    schedule: wanted.filter((reminder) => !scheduled.includes(reminder.identifier)),
  };
}
