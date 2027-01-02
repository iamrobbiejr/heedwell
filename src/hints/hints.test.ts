import { addTextCapture } from '@/captures/store';
import { migrate, type Database } from '@/db/migrate';
import { openTestDatabase } from '@/db/test-database';
import { changeSettings, defaultSettings } from '@/settings/store';

import { randomHintTime } from './schedule';
import {
  addHint,
  allHints,
  finishHint,
  keepForOccasion,
  nextHintAt,
  redrawNextHint,
  refreshHints,
  skipHint,
} from './store';

let db: Database;
beforeEach(async () => {
  db = openTestDatabase();
  await migrate(db);
});

const day = (date: number, hour = 12) => new Date(2027, 0, date, hour);
const add = async (title: string) => addHint(db, await addTextCapture(db, title), title);
const byStatus = async (status: string) =>
  (await allHints(db)).filter((hint) => hint.status === status).map(({ title }) => title);
const DAY = 24 * 60 * 60 * 1000;

it('draws a time 2 to 4 weeks ahead and never in quiet hours', () => {
  const quiet = { quietOn: true, quietStart: 18 * 60, quietEnd: 11 * 60 };
  const now = day(1);
  for (let i = 0; i <= 100; i++) {
    const at = new Date(randomHintTime(now, 'normal', quiet, () => Math.min(i / 100, 0.999)));
    const days = (at.getTime() - now.getTime()) / DAY;
    expect(days).toBeGreaterThan(13);
    expect(days).toBeLessThan(30);
    expect(at.getHours()).toBeGreaterThanOrEqual(11);
    expect(at.getHours()).toBeLessThan(18);
  }
});

it('brings up one hint, gives five days, then puts it back', async () => {
  await add('Peonies');
  await add('Jazz');
  expect(await refreshHints(db, day(1), () => 0)).toBe(false);
  expect(await nextHintAt(db)).toBe(day(15, 9).getTime());

  expect(await refreshHints(db, day(15, 8), () => 0)).toBe(false);
  expect(await refreshHints(db, day(15, 10), () => 0)).toBe(true);
  const [first] = await byStatus('suggested');
  expect(await byStatus('suggested')).toHaveLength(1);
  expect(await nextHintAt(db)).toBe(day(29, 9).getTime());

  await refreshHints(db, day(20), () => 0);
  expect(await byStatus('suggested')).toEqual([first]);
  await refreshHints(db, day(21), () => 0);
  expect(await byStatus('suggested')).toEqual([]);

  // The one that has not come up yet goes next.
  await refreshHints(db, day(29, 10), () => 0);
  expect(await byStatus('suggested')).not.toEqual([first]);
});

it('gives the full five days when the app is opened late', async () => {
  await add('Peonies');
  await refreshHints(db, day(1), () => 0);
  await refreshHints(db, day(28), () => 0);
  await refreshHints(db, new Date(2027, 1, 2, 9), () => 0);
  expect(await byStatus('suggested')).toEqual(['Peonies']);
});

it('brings an occasion up five days before, and lets it go afterwards', async () => {
  await add('Peonies');
  const [{ id }] = await allHints(db);
  await keepForOccasion(db, id, '2027-01-20');
  await refreshHints(db, day(14), () => 0);
  expect(await byStatus('unused')).toEqual(['Peonies']);
  expect(await nextHintAt(db)).toBeNull();
  await refreshHints(db, day(15, 1), () => 0);
  expect(await byStatus('suggested')).toEqual(['Peonies']);
  await refreshHints(db, day(20, 23), () => 0);
  expect(await byStatus('suggested')).toEqual(['Peonies']);
  await refreshHints(db, day(21, 0), () => 0);
  expect(await allHints(db)).toMatchObject([{ status: 'unused', occasionDate: null }]);
});

it('stops when everything is done, skipped hints wait, and the pace can be off', async () => {
  await add('Peonies');
  const [{ id }] = await allHints(db);
  await refreshHints(db, day(1), () => 0);
  await refreshHints(db, day(16), () => 0);
  await skipHint(db, id);
  await refreshHints(db, day(16), () => 0);
  expect(await byStatus('unused')).toEqual(['Peonies']);

  await changeSettings(db, { hintPace: 'off' });
  await refreshHints(db, day(17), () => 0);
  expect(await nextHintAt(db)).toBeNull();
  await changeSettings(db, { hintPace: 'often' });
  await redrawNextHint(db);
  await refreshHints(db, day(17), () => 0);
  expect(await nextHintAt(db)).toBe(day(24, 9).getTime());

  await finishHint(db, id);
  await refreshHints(db, day(18), () => 0);
  expect(await nextHintAt(db)).toBeNull();
  expect(defaultSettings.hintPace).toBe('normal');
});
