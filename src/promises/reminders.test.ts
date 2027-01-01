import { MAX_REMINDERS, planReminders } from './plan-reminders';
import { readReminderData } from './reminder-data';
import type { PromiseItem } from './store';
import { defaultDueAt, isForToday, movedMessage, promiseStatus, splitCapture, whenText } from './wording';

const now = new Date(2027, 0, 4, 12).getTime();
const hour = 60 * 60 * 1000;
const promise = (changes: Partial<PromiseItem> = {}): PromiseItem => ({
  id: 1,
  captureId: null,
  title: 'Fix the shelf',
  note: '',
  dueAt: now + hour,
  remindAt: now + hour,
  snoozeCount: 0,
  status: 'open',
  ...changes,
});

describe('planning reminders', () => {
  it('gives the first two reminders buttons, and the third only the choice', () => {
    const [first] = planReminders([promise()], [], now).schedule;
    const [second] = planReminders([promise({ snoozeCount: 1 })], [], now).schedule;
    const [third] = planReminders([promise({ snoozeCount: 2 })], [], now).schedule;
    expect([first.category, second.category, third.category]).toEqual(['promise', 'promise', undefined]);
  });

  it('leaves a correct schedule alone and replaces one that moved', () => {
    const [{ identifier }] = planReminders([promise()], [], now).schedule;
    expect(planReminders([promise()], [identifier, 'someone-else'], now)).toEqual({
      cancel: [],
      schedule: [],
    });
    const moved = planReminders([promise({ remindAt: now + 2 * hour })], [identifier], now);
    expect(moved.cancel).toEqual([identifier]);
    expect(moved.schedule).toHaveLength(1);
  });

  it('cancels finished promises and schedules nothing in the past', () => {
    const [{ identifier }] = planReminders([promise()], [], now).schedule;
    expect(planReminders([promise({ status: 'done' })], [identifier], now)).toEqual({
      cancel: [identifier],
      schedule: [],
    });
    expect(planReminders([promise({ remindAt: now })], [], now).schedule).toEqual([]);
  });

  it('keeps the soonest when there are too many', () => {
    const many = Array.from({ length: 80 }, (_, i) => promise({ id: i + 1, remindAt: now + (80 - i) * hour }));
    const { schedule } = planReminders(many, [], now);
    expect(schedule).toHaveLength(MAX_REMINDERS);
    expect(schedule[0].data.promiseId).toBe(80);
  });
});

it('reads reminder data from the app and from Android’s background task', () => {
  const data = { promiseId: 3, remindAt: now };
  expect(readReminderData({ data })).toEqual(data);
  expect(readReminderData({ dataString: JSON.stringify(data) })).toEqual(data);
  expect(readReminderData({ dataString: 'nonsense' })).toBeNull();
  expect(readReminderData({ data: {} })).toBeNull();
  expect(readReminderData({})).toBeNull();
});

it('describes a promise without scolding', () => {
  expect(promiseStatus(promise({ remindAt: now - 72 * hour }), now)).toBe('Still on for this?');
  expect(promiseStatus(promise({ snoozeCount: 1 }), now)).toMatch(/^Snoozed\. Next reminder: today/);
  expect(movedMessage('Fix the shelf', now + 24 * hour, now)).toMatch(/moved it to tomorrow/);
  expect(whenText(now + 24 * hour, now)).toMatch(/^Tomorrow/);
  expect(whenText(now + 24 * 400 * hour, now)).toMatch(/2028/);
});

it('puts today and earlier on Home, and the rest under Later', () => {
  expect(isForToday(promise({ remindAt: now - 72 * hour }), now)).toBe(true);
  expect(isForToday(promise({ remindAt: new Date(2027, 0, 4, 23, 59).getTime() }), now)).toBe(true);
  expect(isForToday(promise({ remindAt: new Date(2027, 0, 5).getTime() }), now)).toBe(false);
});

it('suggests nine tomorrow morning', () => {
  expect(new Date(defaultDueAt(new Date(2027, 0, 31, 23, 50)))).toEqual(new Date(2027, 1, 1, 9));
});

it('keeps every word of a long capture', () => {
  expect(splitCapture(' Call  mum ')).toEqual({ title: 'Call mum', note: '' });
  const long = 'please '.repeat(20).trim();
  const split = splitCapture(long);
  expect(split.title.length).toBeLessThanOrEqual(81);
  expect(split.note).toBe(long);
});
