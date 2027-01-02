import { addDays, dateKey } from '@/picks/dates';
import type { HintPace } from '@/settings/store';
import { afterQuiet, atMinutes, type QuietHours } from '@/settings/time';

/** How long there is to act on a hint, and how early an occasion comes up. */
export const DAYS_TO_ACT = 5;

/** Shortest and longest wait between surprise nudges, in days. */
const paces: Record<Exclude<HintPace, 'off'>, [number, number]> = {
  often: [7, 14],
  normal: [14, 28],
  rarely: [28, 56],
};

const MORNING = 9 * 60;
const EVENING = 20 * 60;

/** A random day within the pace, at a random time of day outside quiet hours. */
export function randomHintTime(
  now: Date,
  pace: Exclude<HintPace, 'off'>,
  quiet: QuietHours,
  random: () => number = Math.random
) {
  const [shortest, longest] = paces[pace];
  const days = shortest + Math.floor(random() * (longest - shortest + 1));
  const minutes = MORNING + Math.floor(random() * (EVENING - MORNING + 1));
  return afterQuiet(atMinutes(now, minutes, days), quiet).getTime();
}

/** Occasions are saved as a day, for example 2027-02-14. */
export function dayFromKey(key: string) {
  const [year, month, day] = key.split('-').map(Number);
  return new Date(year, month - 1, day, 12);
}

/** The first day an occasion's hint comes up. */
export const occasionStarts = (occasionDate: string) =>
  addDays(dayFromKey(occasionDate), -DAYS_TO_ACT);

/** The last day to act. */
export const actBy = (hint: { occasionDate: string | null; lastSuggestedAt: number | null }) =>
  hint.occasionDate ?? dateKey(addDays(new Date(hint.lastSuggestedAt ?? 0), DAYS_TO_ACT));
