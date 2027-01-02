/** Times of day are minutes after midnight, in the phone's local time. */

export type QuietHours = { quietOn: boolean; quietStart: number; quietEnd: number };

/** `days` after this date, at this time of day. */
export function atMinutes(date: Date, minutes: number, days = 0) {
  return new Date(
    date.getFullYear(),
    date.getMonth(),
    date.getDate() + days,
    Math.floor(minutes / 60),
    minutes % 60
  );
}

export const minutesOf = (date: Date) => date.getHours() * 60 + date.getMinutes();

/** Quiet hours usually run past midnight. The end itself is no longer quiet. */
export function isQuiet(minutes: number, { quietOn, quietStart, quietEnd }: QuietHours) {
  if (!quietOn || quietStart === quietEnd) return false;
  return quietStart < quietEnd
    ? minutes >= quietStart && minutes < quietEnd
    : minutes >= quietStart || minutes < quietEnd;
}

/** The same time, or the end of the quiet hours it falls in. */
export function afterQuiet(date: Date, quiet: QuietHours) {
  const minutes = minutesOf(date);
  if (!isQuiet(minutes, quiet)) return date;
  return atMinutes(date, quiet.quietEnd, minutes < quiet.quietEnd ? 0 : 1);
}

export const timeText = (minutes: number) =>
  atMinutes(new Date(), minutes).toLocaleTimeString(undefined, {
    hour: 'numeric',
    minute: '2-digit',
  });
