import { dateKey, addDays } from '@/picks/dates';

import { isWaiting, type PromiseItem } from './store';

const time = (date: Date) =>
  date.toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' });

/** For example "Today, 6:00 PM" or "Sat, 9 Jan, 6:00 PM". */
export function whenText(at: number, now: number) {
  const date = new Date(at);
  const today = new Date(now);
  let day = date.toLocaleDateString(undefined, {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    ...(date.getFullYear() !== today.getFullYear() && { year: 'numeric' }),
  });
  if (dateKey(date) === dateKey(today)) day = 'Today';
  if (dateKey(date) === dateKey(addDays(today, 1))) day = 'Tomorrow';
  return `${day}, ${time(date)}`;
}

/** "Today" and "Tomorrow" lose their capital. Names of days and months keep theirs. */
const midSentence = (when: string) =>
  when.replace(/^(Today|Tomorrow)/, (word) => word.toLowerCase());

/** Never "overdue": the app does not scold. */
export function promiseStatus(promise: PromiseItem, now: number) {
  if (isWaiting(promise, now)) return 'Still on for this?';
  const when = whenText(promise.remindAt, now);
  return promise.snoozeCount > 0 ? `Snoozed. Next reminder: ${midSentence(when)}` : when;
}

export const movedMessage = (title: string, dueAt: number, now: number) =>
  `I haven’t forgotten: “${title}”. I can’t do it as planned, so I’ve moved it to ${midSentence(whenText(dueAt, now))}.`;

export const droppedMessage = (title: string) =>
  `About “${title}”: I won’t be able to do it, and I wanted to tell you myself.`;

const TITLE_LENGTH = 80;

/** A short capture becomes the title. A long one keeps its full words in the note. */
export function splitCapture(text: string): { title: string; note: string } {
  const words = text.trim().replace(/\s+/g, ' ');
  if (words.length <= TITLE_LENGTH) return { title: words, note: '' };
  const cut = words.lastIndexOf(' ', TITLE_LENGTH);
  return { title: `${words.slice(0, cut > 0 ? cut : TITLE_LENGTH)}…`, note: text.trim() };
}

/** Due today, or passed and still waiting for an answer. */
export const isForToday = (promise: PromiseItem, now: number) =>
  dateKey(new Date(promise.remindAt)) <= dateKey(new Date(now));

/** Tomorrow at nine in the morning. */
export function defaultDueAt(now: Date) {
  const date = addDays(now, 1);
  date.setHours(9, 0, 0, 0);
  return date.getTime();
}
