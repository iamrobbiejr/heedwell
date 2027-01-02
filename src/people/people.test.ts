import { migrate, type Database } from '@/db/migrate';
import { openTestDatabase } from '@/db/test-database';

import { isDue, lastContactText, rhythmText } from './rhythm';
import { addPerson, deletePerson, getPerson, markContacted, snoozePerson, todaysPeople } from './store';

let db: Database;
beforeEach(async () => {
  db = openTestDatabase();
  await migrate(db);
});

const day = (date: number, hour = 12) => new Date(2027, 0, date, hour);
const add = (name: string, rhythmDays = 7, added = day(1)) =>
  addPerson(db, { name, phone: '', rhythmDays }, added.getTime());
const names = async (now: Date) => (await todaysPeople(db, now)).map(({ name }) => name);

it('never suggests more than two people a day, whoever has waited longest first', async () => {
  const [ana, ben, cleo, dan] = [await add('Ana'), await add('Ben'), await add('Cleo'), await add('Dan')];
  await markContacted(db, ana, day(3).getTime());
  await markContacted(db, ben, day(1).getTime());
  await markContacted(db, cleo, day(2).getTime());
  await markContacted(db, dan, day(4).getTime());
  expect(await names(day(20))).toEqual(['Ben', 'Cleo']);

  // Dealing with someone, in any way, does not bring up a third person that day.
  await markContacted(db, ben, day(20).getTime());
  await snoozePerson(db, cleo, day(20));
  expect(await names(day(20, 18))).toEqual([]);
  expect(await names(day(21))).toEqual(['Ana', 'Dan']);
  await deletePerson(db, ana);
  expect(await names(day(21))).toEqual(['Dan']);
});

it('keeps the limit when two screens load at the same moment', async () => {
  for (const name of ['A', 'B', 'C', 'D']) await add(name);
  await Promise.all([todaysPeople(db, day(5)), todaysPeople(db, day(5))]);
  expect(await names(day(5))).toHaveLength(2);
});

it('brings people back after their rhythm or snooze, by whole days', async () => {
  const id = await add('Ana', 7);
  expect(await names(day(1))).toEqual(['Ana']);
  await markContacted(db, id, day(1, 23).getTime());
  const person = (await getPerson(db, id))!;
  expect([isDue(person, day(7)), isDue(person, day(8, 0))]).toEqual([false, true]);
  await snoozePerson(db, id, day(8, 23));
  const snoozed = (await getPerson(db, id))!;
  expect([isDue(snoozed, day(10)), isDue(snoozed, day(11, 0))]).toEqual([false, true]);
});

it('describes people without scolding', async () => {
  const id = await add('Ana');
  const person = (await getPerson(db, id))!;
  const text = (last: Date, now: Date) =>
    lastContactText({ ...person, lastContactedAt: last.getTime() }, now.getTime());
  expect(lastContactText(person, 0)).toBe('Not marked as contacted yet');
  expect(text(day(5, 23), day(6, 1))).toBe('Last in touch yesterday');
  expect(text(day(1), day(29))).toBe('Last in touch 4 weeks ago');
  expect([rhythmText(7), rhythmText(1), rhythmText(10)]).toEqual(['Weekly', 'Every day', 'Every 10 days']);
});
