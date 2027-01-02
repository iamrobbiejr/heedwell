import { addDays, dateKey } from '@/picks/dates';

import type { Person } from './store';

export const RHYTHMS = [
  { days: 7, label: 'Weekly' },
  { days: 14, label: 'Every 2 weeks' },
  { days: 30, label: 'Monthly' },
] as const;

export const MAX_RHYTHM_DAYS = 365;

export const rhythmText = (days: number) =>
  RHYTHMS.find((rhythm) => rhythm.days === days)?.label ??
  (days === 1 ? 'Every day' : `Every ${days} days`);

/** Someone new is due straight away: they were added for a reason. */
const dueAt = ({ lastContactedAt, rhythmDays, createdAt }: Person) =>
  lastContactedAt === null ? createdAt : addDays(new Date(lastContactedAt), rhythmDays).getTime();

/** Whole days, so the time of the last call makes no difference. */
export function isDue(person: Person, day: Date) {
  const today = dateKey(day);
  const snoozed = person.snoozedUntil !== null && dateKey(new Date(person.snoozedUntil)) > today;
  return !snoozed && dateKey(new Date(dueAt(person))) <= today;
}

export const longestWaitFirst = (a: Person, b: Person) => dueAt(a) - dueAt(b) || a.id - b.id;

const DAY = 24 * 60 * 60 * 1000;

/** States when, and never says that someone is late. */
export function lastContactText({ lastContactedAt }: Person, now: number) {
  if (lastContactedAt === null) return 'Not marked as contacted yet';
  const midday = (at: number) => addDays(new Date(at), 0).getTime();
  const days = Math.max(0, Math.round((midday(now) - midday(lastContactedAt)) / DAY));
  if (days === 0) return 'Last in touch today';
  if (days === 1) return 'Last in touch yesterday';
  if (days < 14) return `Last in touch ${days} days ago`;
  if (days < 60) return `Last in touch ${Math.round(days / 7)} weeks ago`;
  return `Last in touch ${Math.round(days / 30)} months ago`;
}
