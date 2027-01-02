import { occasionStarts } from '@/hints/schedule';
import { isDue } from '@/people/rhythm';
import type { Person } from '@/people/store';
import type { Settings } from '@/settings/store';
import { afterQuiet, atMinutes, isQuiet } from '@/settings/time';

export type NudgeKind = 'people' | 'hint' | 'checkin';

export type Nudge = {
  identifier: string;
  title: string;
  body: string;
  kind: NudgeKind;
  /** Once at a moment, or every day at a time. */
  when: { at: number } | { hour: number; minute: number };
};

type Facts = {
  people: readonly Person[];
  /** Whether today still has someone to suggest. */
  someoneToday: boolean;
  /** Unused hints kept for an occasion. */
  occasions: readonly { id: number; occasionDate: string }[];
  nextHintAt: number | null;
  settings: Settings;
};

/** With 50 promises and three other nudges, this stays under the 64 that iOS keeps. */
const MAX_OCCASIONS = 8;

// Anyone can read a lock screen, so the words never say who or what it is about.
const HINT_TITLE = 'A small surprise to plan';
const HINT_BODY = 'Open Heedwell when you have a quiet moment.';

/** When the next person is due, within the longest rhythm. */
function nextPeopleAt({ people, someoneToday, settings }: Facts, now: number) {
  const today = new Date(now);
  for (let days = 0; days <= 366; days++) {
    const at = afterQuiet(atMinutes(today, settings.peopleTime, days), settings);
    if (at.getTime() <= now) continue;
    const day = atMinutes(today, 12 * 60, days);
    if (days === 0 ? someoneToday : people.some((person) => isDue(person, day))) {
      return at.getTime();
    }
  }
  return null;
}

function wantedNudges(facts: Facts, now: number): Nudge[] {
  const { settings, occasions, nextHintAt } = facts;
  const nudges: Nudge[] = [];

  const peopleAt = settings.peopleOn ? nextPeopleAt(facts, now) : null;
  if (peopleAt !== null) {
    nudges.push({
      identifier: `nudge-people-${peopleAt}`,
      title: 'Someone to catch up with',
      body: 'A quick hello goes a long way.',
      kind: 'people',
      when: { at: peopleAt },
    });
  }

  if (nextHintAt !== null) {
    const at = afterQuiet(new Date(nextHintAt), settings).getTime();
    if (at > now) {
      nudges.push({
        identifier: `nudge-hint-${at}`,
        title: HINT_TITLE,
        body: HINT_BODY,
        kind: 'hint',
        when: { at },
      });
    }
  }

  const soonest = occasions
    .map(({ id, occasionDate }) => ({
      id,
      at: afterQuiet(atMinutes(occasionStarts(occasionDate), settings.peopleTime), settings).getTime(),
    }))
    .filter(({ at }) => at > now)
    .sort((a, b) => a.at - b.at)
    .slice(0, MAX_OCCASIONS);
  for (const { id, at } of soonest) {
    nudges.push({
      identifier: `nudge-occasion-${id}-${at}`,
      title: HINT_TITLE,
      body: HINT_BODY,
      kind: 'hint',
      when: { at },
    });
  }

  if (settings.checkInOn) {
    const minutes = isQuiet(settings.checkInTime, settings)
      ? settings.quietEnd
      : settings.checkInTime;
    nudges.push({
      identifier: `nudge-checkin-${minutes}`,
      title: 'Did they ask for or mention anything today?',
      body: 'Tap to record it in a few seconds.',
      kind: 'checkin',
      when: { hour: Math.floor(minutes / 60), minute: minutes % 60 },
    });
  }
  return nudges;
}

/** Compares what the phone has scheduled with what it should have. */
export function planNudges(facts: Facts, scheduled: readonly string[], now: number) {
  const wanted = wantedNudges(facts, now);
  const identifiers = new Set(wanted.map(({ identifier }) => identifier));
  return {
    cancel: scheduled.filter((id) => id.startsWith('nudge-') && !identifiers.has(id)),
    schedule: wanted.filter(({ identifier }) => !scheduled.includes(identifier)),
  };
}
