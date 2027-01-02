import type { Database } from '@/db/migrate';
import { addDays, dateKey } from '@/picks/dates';

import { isDue, longestWaitFirst } from './rhythm';

export type Person = {
  id: number;
  name: string;
  phone: string;
  rhythmDays: number;
  lastContactedAt: number | null;
  snoozedUntil: number | null;
  createdAt: number;
};

export type PersonDetails = Pick<Person, 'name' | 'phone' | 'rhythmDays'>;

export const MAX_PEOPLE_A_DAY = 2;
export const SNOOZE_DAYS = 3;

export async function addPerson(
  db: Database,
  { name, phone, rhythmDays }: PersonDetails,
  now = Date.now()
) {
  const result = await db.runAsync(
    'INSERT INTO Person (name, phone, rhythmDays, createdAt) VALUES (?, ?, ?, ?)',
    name.trim(),
    phone.trim(),
    rhythmDays,
    now
  );
  return result.lastInsertRowId;
}

export async function editPerson(
  db: Database,
  id: number,
  { name, phone, rhythmDays }: PersonDetails
) {
  await db.runAsync(
    'UPDATE Person SET name = ?, phone = ?, rhythmDays = ? WHERE id = ?',
    name.trim(),
    phone.trim(),
    rhythmDays,
    id
  );
}

/** Their place in today's suggestions stays used, so nobody is pushed in to fill it. */
export async function deletePerson(db: Database, id: number) {
  await db.runAsync('DELETE FROM Person WHERE id = ?', id);
}

export function getPerson(db: Database, id: number) {
  return db.getFirstAsync<Person>('SELECT * FROM Person WHERE id = ?', id);
}

export function allPeople(db: Database) {
  return db.getAllAsync<Person>('SELECT * FROM Person ORDER BY name COLLATE NOCASE, id');
}

export async function markContacted(db: Database, id: number, now = Date.now()) {
  await db.runAsync(
    'UPDATE Person SET lastContactedAt = ?, snoozedUntil = NULL WHERE id = ?',
    now,
    id
  );
}

export async function snoozePerson(db: Database, id: number, now = new Date()) {
  await db.runAsync(
    'UPDATE Person SET snoozedUntil = ? WHERE id = ?',
    addDays(now, SNOOZE_DAYS).getTime(),
    id
  );
}

/**
 * At most two people a day, whoever has waited longest first. The day's choice is
 * saved, so dealing with someone does not bring up a third person.
 */
export async function todaysPeople(db: Database, now = new Date()): Promise<Person[]> {
  const today = dateKey(now);
  const due = (await allPeople(db)).filter((person) => isDue(person, now)).sort(longestWaitFirst);
  for (const person of due) {
    // One statement, so two screens loading at once cannot go past the limit.
    await db.runAsync(
      `INSERT OR IGNORE INTO PersonSuggestion (date, personId)
        SELECT ?, ? WHERE (SELECT COUNT(*) FROM PersonSuggestion WHERE date = ?) < ${MAX_PEOPLE_A_DAY}`,
      today,
      person.id,
      today
    );
  }
  await db.runAsync('DELETE FROM PersonSuggestion WHERE date < ?', today);
  const chosen = await db.getAllAsync<{ personId: number }>(
    'SELECT personId FROM PersonSuggestion WHERE date = ?',
    today
  );
  return due.filter((person) => chosen.some(({ personId }) => personId === person.id));
}
