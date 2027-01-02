import { getPicks } from '@/picks/store';

import { migrate } from './migrate';
import { openTestDatabase } from './test-database';

it('keeps the picks of someone updating from the first version', async () => {
  const db = openTestDatabase();
  // Exactly what the first version created and saved.
  await db.execAsync(`
    CREATE TABLE DailyPick (date TEXT PRIMARY KEY NOT NULL, quoteId TEXT NOT NULL, quoteRound INTEGER NOT NULL);
    CREATE TABLE WeeklyPick (weekStartDate TEXT PRIMARY KEY NOT NULL, scriptureId TEXT NOT NULL,
      scriptureRound INTEGER NOT NULL, lessonId TEXT NOT NULL, lessonRound INTEGER NOT NULL);
    INSERT INTO DailyPick VALUES ('2027-01-05', 'q3', 1);
    INSERT INTO WeeklyPick VALUES ('2027-01-04', 's2', 1, 'l1', 1);
    PRAGMA user_version = 1;
  `);
  await migrate(db);
  await migrate(db);
  const ids = { quotes: ['q1', 'q2', 'q3'], words: ['w1'], scriptures: ['s1', 's2'], lessons: ['l1', 'l2'] };
  expect(await getPicks(db, new Date(2027, 0, 5, 12), ids)).toEqual({
    quoteId: 'q3',
    wordId: 'w1',
    scriptureId: 's2',
    lessonId: 'l1',
  });
  expect(await db.getAllAsync('SELECT * FROM Promise')).toEqual([]);
});
