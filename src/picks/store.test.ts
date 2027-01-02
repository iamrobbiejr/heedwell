import { migrate, type Database } from '@/db/migrate';
import { openTestDatabase } from '@/db/test-database';

import { addDays } from './dates';
import { getPicks } from './store';

const ids = {
  quotes: ['q1', 'q2', 'q3', 'q4', 'q5'],
  words: ['w1', 'w2', 'w3', 'w4'],
  scriptures: ['s1', 's2', 's3', 's4'],
  lessons: ['l1', 'l2', 'l3'],
};
const monday = new Date(2027, 0, 4, 12);

let db: Database;
beforeEach(async () => {
  db = openTestDatabase();
  await migrate(db);
});

it('keeps the same picks all day and after a restart', async () => {
  const first = await getPicks(db, new Date(2027, 0, 4, 0, 0), ids);
  await migrate(db); // what a restart runs
  expect(await getPicks(db, new Date(2027, 0, 4, 23, 59), ids)).toEqual(first);
});

it('changes the quote at midnight', async () => {
  const before = await getPicks(db, new Date(2027, 0, 4, 23, 59, 59), ids);
  const after = await getPicks(db, new Date(2027, 0, 5, 0, 0, 0), ids);
  expect(after.quoteId).not.toBe(before.quoteId);
  expect(after.wordId).not.toBe(before.wordId);
});

it('keeps scripture and lesson from Monday to Sunday and changes both on Monday', async () => {
  const first = await getPicks(db, monday, ids);
  for (let day = 1; day < 7; day++) {
    const picks = await getPicks(db, addDays(monday, day), ids);
    expect(picks).toMatchObject({ scriptureId: first.scriptureId, lessonId: first.lessonId });
  }
  const next = await getPicks(db, new Date(2027, 0, 11, 0, 0, 0), ids);
  expect(next.scriptureId).not.toBe(first.scriptureId);
  expect(next.lessonId).not.toBe(first.lessonId);
});

it('uses every entry once per round and never shows one twice in a row', async () => {
  const shown: string[] = [];
  const rounds = 20;
  for (let day = 0; day < ids.quotes.length * rounds; day++) {
    shown.push((await getPicks(db, addDays(monday, day), ids)).quoteId);
  }
  for (let round = 0; round < rounds; round++) {
    const start = round * ids.quotes.length;
    expect(new Set(shown.slice(start, start + ids.quotes.length)).size).toBe(ids.quotes.length);
  }
  shown.slice(1).forEach((id, index) => expect(id).not.toBe(shown[index]));
});

it('runs separate rounds for scriptures and lessons', async () => {
  const weeks = [];
  for (let week = 0; week < 12; week++) weeks.push(await getPicks(db, addDays(monday, week * 7), ids));
  for (let i = 0; i < 12; i += 4) {
    expect(new Set(weeks.slice(i, i + 4).map((week) => week.scriptureId)).size).toBe(4);
  }
  for (let i = 0; i < 12; i += 3) {
    expect(new Set(weeks.slice(i, i + 3).map((week) => week.lessonId)).size).toBe(3);
  }
});

it('keeps a saved day when the clock goes back', async () => {
  const today = await getPicks(db, monday, ids);
  await getPicks(db, addDays(monday, 1), ids);
  expect(await getPicks(db, monday, ids)).toEqual(today);
});

it('replaces only an entry that an update removed', async () => {
  const before = await getPicks(db, monday, ids);
  const updated = { ...ids, scriptures: ids.scriptures.filter((id) => id !== before.scriptureId) };
  const after = await getPicks(db, monday, updated);
  expect(updated.scriptures).toContain(after.scriptureId);
  expect(after).toMatchObject({ quoteId: before.quoteId, wordId: before.wordId, lessonId: before.lessonId });
  expect(await getPicks(db, monday, updated)).toEqual(after);
});

it('works with a single entry', async () => {
  const one = { quotes: ['q'], words: ['w'], scriptures: ['s'], lessons: ['l'] };
  await getPicks(db, monday, one);
  expect(await getPicks(db, addDays(monday, 7), one)).toEqual({
    quoteId: 'q',
    wordId: 'w',
    scriptureId: 's',
    lessonId: 'l',
  });
});

it('gives simultaneous calls the same answer', async () => {
  const results = await Promise.all([1, 2, 3].map(() => getPicks(db, monday, ids)));
  expect(results[1]).toEqual(results[0]);
  expect(results[2]).toEqual(results[0]);
});
