import type { Person } from '@/people/store';
import { readNudge } from '@/promises/reminder-data';
import { defaultSettings } from '@/settings/store';
import { afterQuiet } from '@/settings/time';

import { planNudges } from './plan-nudges';

const at = (date: number, hour = 12, minute = 0) => new Date(2027, 0, date, hour, minute);
const now = at(4).getTime();
const person = (changes: Partial<Person> = {}): Person => ({
  id: 1,
  name: 'Ana',
  phone: '0771234567',
  rhythmDays: 7,
  lastContactedAt: at(1).getTime(),
  snoozedUntil: null,
  createdAt: 0,
  ...changes,
});
const facts = {
  people: [] as Person[],
  someoneToday: false,
  occasions: [] as { id: number; occasionDate: string }[],
  nextHintAt: null as number | null,
  settings: defaultSettings,
};
const kinds = (changes: Partial<typeof facts>, time = now) =>
  planNudges({ ...facts, ...changes }, [], time).schedule;

it('moves only what falls in quiet hours to their end', () => {
  const quiet = { quietOn: true, quietStart: 22 * 60, quietEnd: 7 * 60 };
  expect(afterQuiet(at(4, 23), quiet)).toEqual(at(5, 7));
  expect(afterQuiet(at(4, 3), quiet)).toEqual(at(4, 7));
  expect(afterQuiet(at(4, 7), quiet)).toEqual(at(4, 7));
  expect(afterQuiet(at(4, 21, 59), quiet)).toEqual(at(4, 21, 59));
  expect(afterQuiet(at(4, 23), { ...quiet, quietOn: false })).toEqual(at(4, 23));
  expect(afterQuiet(at(4, 14), { quietOn: true, quietStart: 780, quietEnd: 900 })).toEqual(at(4, 15));
});

it('never says who or what it is about', () => {
  const nudges = kinds({
    people: [person()],
    nextHintAt: at(20).getTime(),
    occasions: [{ id: 9, occasionDate: '2027-01-30' }],
    settings: { ...defaultSettings, checkInOn: true },
  });
  expect(nudges.map(({ kind }) => kind)).toEqual(['people', 'hint', 'hint', 'checkin']);
  expect(nudges.map(({ title, body }) => title + body).join()).not.toMatch(/Ana|077|30|occasion/i);
});

it('schedules one people notification, on the next day someone is due', () => {
  expect(kinds({ people: [person()] })).toMatchObject([{ when: { at: at(8, 9).getTime() } }]);
  expect(kinds({ people: [person({ lastContactedAt: at(28).getTime() })] })).toHaveLength(1);
  const early = at(4, 6).getTime();
  expect(kinds({ people: [person()], someoneToday: true }, early)).toMatchObject([
    { when: { at: at(4, 9).getTime() } },
  ]);
  expect(kinds({ people: [person()], settings: { ...defaultSettings, peopleOn: false } })).toEqual([]);
});

it('keeps hints and the check-in out of quiet hours', () => {
  expect(kinds({ nextHintAt: at(20, 23).getTime() })).toMatchObject([
    { when: { at: at(21, 7).getTime() } },
  ]);
  const settings = { ...defaultSettings, checkInOn: true, checkInTime: 23 * 60 };
  expect(kinds({ settings })).toMatchObject([{ when: { hour: 7, minute: 0 } }]);
});

it('leaves a correct schedule alone, replaces what moved, and touches nothing else', () => {
  const checkInOn = { ...facts, settings: { ...defaultSettings, checkInOn: true } };
  const [{ identifier }] = planNudges(checkInOn, [], now).schedule;
  expect(planNudges(checkInOn, [identifier, 'promise-1-2'], now)).toEqual({ cancel: [], schedule: [] });
  expect(planNudges(facts, [identifier, 'promise-1-2'], now).cancel).toEqual([identifier]);
});

it('reads which nudge was tapped', () => {
  expect(readNudge({ data: { nudge: 'checkin' } })).toBe('checkin');
  expect(readNudge({ data: { nudge: 'else' } })).toBeNull();
  expect(readNudge({ data: { promiseId: 1, remindAt: 2 } })).toBeNull();
});
