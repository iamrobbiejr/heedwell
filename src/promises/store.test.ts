import { addTextCapture, inboxCaptures } from '@/captures/store';
import { migrate, type Database } from '@/db/migrate';
import { openTestDatabase } from '@/db/test-database';

import {
  addPromise,
  completePromise,
  dropPromise,
  editPromise,
  getPromise,
  movePromise,
  mustChoose,
  openPromises,
  SNOOZE_MS,
  snoozePromise,
} from './store';

const due = new Date(2027, 0, 4, 18).getTime();
const details = { title: 'Fix the shelf', note: '', dueAt: due };

let db: Database;
let id: number;
beforeEach(async () => {
  db = openTestDatabase();
  await migrate(db);
  id = await addPromise(db, details, null);
});

const current = async () => (await getPromise(db, id))!;
/** Answers the reminder that is showing now. */
const snooze = async (at: number) => snoozePromise(db, id, (await current()).remindAt, at);
const snoozeTwice = async () => {
  await snooze(due);
  await snooze(due + SNOOZE_MS);
};

it('snoozes for an hour from the tap, twice, then asks for a choice', async () => {
  expect(mustChoose(await current())).toBe(false);

  expect(await snooze(due + 5000)).toBe(true);
  expect(await current()).toMatchObject({ snoozeCount: 1, remindAt: due + 5000 + SNOOZE_MS });
  expect(mustChoose(await current())).toBe(false);

  expect(await snooze(due + 2 * SNOOZE_MS)).toBe(true);
  expect(await current()).toMatchObject({ snoozeCount: 2, dueAt: due, status: 'open' });
  expect(mustChoose(await current())).toBe(true);
});

it('refuses a third snooze and changes nothing', async () => {
  await snoozeTwice();
  const before = await current();
  expect(await snooze(due + 3 * SNOOZE_MS)).toBe(false);
  expect(await current()).toEqual(before);
});

it('counts one tap once, even when it arrives twice', async () => {
  const results = await Promise.all([
    snoozePromise(db, id, due, due),
    snoozePromise(db, id, due, due + 50),
  ]);
  expect(results.filter(Boolean)).toHaveLength(1);
  expect((await current()).snoozeCount).toBe(1);
});

it('cannot get round the choice by editing', async () => {
  await snoozeTwice();
  const before = await current();
  expect(await editPromise(db, id, { ...details, dueAt: due + 9 * SNOOZE_MS })).toBe(false);
  expect(await current()).toEqual(before);
});

it('keeps used snoozes and the snoozed time when only the words are edited', async () => {
  await snooze(due);
  await editPromise(db, id, { ...details, title: 'Fix both shelves' });
  expect(await current()).toMatchObject({
    title: 'Fix both shelves',
    snoozeCount: 1,
    remindAt: due + SNOOZE_MS,
  });
});

it('moves the reminder when the date is edited, without giving snoozes back', async () => {
  await snooze(due);
  await editPromise(db, id, { ...details, dueAt: due + 9 * SNOOZE_MS });
  expect(await current()).toMatchObject({ snoozeCount: 1, remindAt: due + 9 * SNOOZE_MS });
});

describe('the choice', () => {
  beforeEach(snoozeTwice);

  it('do it now: completes it', async () => {
    await completePromise(db, id);
    expect((await current()).status).toBe('done');
    expect(await openPromises(db)).toEqual([]);
  });

  it('new date: starts afresh with two snoozes', async () => {
    const next = due + 48 * SNOOZE_MS;
    await movePromise(db, id, next);
    expect(await current()).toMatchObject({ dueAt: next, remindAt: next, snoozeCount: 0 });
    expect(await snooze(next)).toBe(true);
    expect(await snooze(next + SNOOZE_MS)).toBe(true);
    expect(await snooze(next + 2 * SNOOZE_MS)).toBe(false);
  });

  it('drop it: leaves the list', async () => {
    await dropPromise(db, id);
    expect((await current()).status).toBe('dropped');
    expect(await openPromises(db)).toEqual([]);
  });
});

it('ignores a reminder for a promise that is already finished', async () => {
  await completePromise(db, id);
  expect(await snooze(due)).toBe(false);
  await dropPromise(db, id);
  await movePromise(db, id, due * 2);
  expect(await current()).toMatchObject({ status: 'done', dueAt: due });
});

it('takes its capture out of the Inbox', async () => {
  const captureId = await addTextCapture(db, 'Call the plumber');
  await addPromise(db, { title: 'Call the plumber', note: '', dueAt: due }, captureId);
  expect(await inboxCaptures(db)).toEqual([]);
});
