/** All functions use the phone's local time. */

const pad = (value: number) => String(value).padStart(2, '0');

/** For example 2027-01-31. */
export function dateKey(date: Date): string {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

/** Noon avoids the hour that clock changes skip or repeat. */
export function addDays(date: Date, days: number): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate() + days, 12);
}

/** The Monday that starts this date's week. */
export function weekKey(date: Date): string {
  const daysSinceMonday = (date.getDay() + 6) % 7;
  return dateKey(addDays(date, -daysSinceMonday));
}

export function daysUntilNextMonday(date: Date): number {
  return 7 - ((date.getDay() + 6) % 7);
}

export function msUntilMidnight(date: Date): number {
  const midnight = new Date(date.getFullYear(), date.getMonth(), date.getDate() + 1);
  return midnight.getTime() - date.getTime();
}
