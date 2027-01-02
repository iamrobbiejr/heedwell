import type { SQLiteDatabase } from 'expo-sqlite';

/** The parts of the database the app uses, so tests can supply their own. */
export type Database = Pick<
  SQLiteDatabase,
  'execAsync' | 'getAllAsync' | 'getFirstAsync' | 'runAsync'
>;

export const DATABASE_NAME = 'heedwell.db';

/** Each entry runs once, in order. Add new ones at the end and never edit an old one. */
const migrations = [
  `
    CREATE TABLE IF NOT EXISTS DailyPick (
      date TEXT PRIMARY KEY NOT NULL,
      quoteId TEXT NOT NULL,
      quoteRound INTEGER NOT NULL
    );
    CREATE TABLE IF NOT EXISTS WeeklyPick (
      weekStartDate TEXT PRIMARY KEY NOT NULL,
      scriptureId TEXT NOT NULL,
      scriptureRound INTEGER NOT NULL,
      lessonId TEXT NOT NULL,
      lessonRound INTEGER NOT NULL
    );
  `,
  `
    CREATE TABLE IF NOT EXISTS Capture (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      type TEXT NOT NULL,
      text TEXT NOT NULL DEFAULT '',
      mediaUri TEXT,
      createdAt INTEGER NOT NULL,
      status TEXT NOT NULL,
      transcript TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS Promise (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      captureId INTEGER REFERENCES Capture(id),
      title TEXT NOT NULL,
      note TEXT NOT NULL DEFAULT '',
      dueAt INTEGER NOT NULL,
      remindAt INTEGER NOT NULL,
      snoozeCount INTEGER NOT NULL DEFAULT 0,
      status TEXT NOT NULL DEFAULT 'open'
    );
    CREATE TABLE IF NOT EXISTS Hint (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      captureId INTEGER REFERENCES Capture(id),
      title TEXT NOT NULL,
      occasionDate TEXT,
      lastSuggestedAt INTEGER,
      status TEXT NOT NULL DEFAULT 'unused'
    );
  `,
  `
    CREATE TABLE IF NOT EXISTS DailyWord (
      date TEXT PRIMARY KEY NOT NULL,
      wordId TEXT NOT NULL,
      wordRound INTEGER NOT NULL
    );
  `,
  `
    CREATE TABLE IF NOT EXISTS Person (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      phone TEXT NOT NULL DEFAULT '',
      rhythmDays INTEGER NOT NULL,
      lastContactedAt INTEGER,
      snoozedUntil INTEGER,
      createdAt INTEGER NOT NULL
    );
    CREATE TABLE IF NOT EXISTS PersonSuggestion (
      date TEXT NOT NULL,
      personId INTEGER NOT NULL,
      PRIMARY KEY (date, personId)
    );
    CREATE TABLE IF NOT EXISTS Setting (
      key TEXT PRIMARY KEY NOT NULL,
      value TEXT NOT NULL
    );
  `,
];

export async function migrate(db: Database) {
  const row = await db.getFirstAsync<{ user_version: number }>('PRAGMA user_version');
  const version = row?.user_version ?? 0;
  if (version >= migrations.length) return;

  await db.execAsync(`PRAGMA journal_mode = 'wal'`);
  for (let next = version; next < migrations.length; next++) {
    await db.execAsync(`${migrations[next]} PRAGMA user_version = ${next + 1};`);
  }
}
