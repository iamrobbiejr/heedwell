import type { SQLiteDatabase } from 'expo-sqlite';

import { choose, type Choice } from './choose';
import { dateKey, weekKey } from './dates';

/** The parts of the database the picks need, so tests can supply their own. */
export type PicksDatabase = Pick<
  SQLiteDatabase,
  'execAsync' | 'getAllAsync' | 'getFirstAsync' | 'runAsync'
>;

export type ContentIds = {
  quotes: readonly string[];
  scriptures: readonly string[];
  lessons: readonly string[];
};

export type PickIds = { quoteId: string; scriptureId: string; lessonId: string };

const DATABASE_VERSION = 1;

export async function migrate(db: PicksDatabase) {
  const row = await db.getFirstAsync<{ user_version: number }>('PRAGMA user_version');
  const version = row?.user_version ?? 0;
  if (version >= DATABASE_VERSION) return;

  await db.execAsync(`
    PRAGMA journal_mode = 'wal';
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
    PRAGMA user_version = ${DATABASE_VERSION};
  `);
}

/** Keeps the saved entry while it still exists in the app, otherwise chooses a new one. */
function keepOrChoose(
  ids: readonly string[],
  saved: Choice | undefined,
  history: readonly Choice[],
  random?: () => number
): Choice {
  return saved && ids.includes(saved.id) ? saved : choose(ids, history, random);
}

async function dailyPick(db: PicksDatabase, date: string, ids: ContentIds, random?: () => number) {
  type Row = { date: string; quoteId: string; quoteRound: number };
  // INSERT OR REPLACE gives a row a new rowid, so rowid order is the order shown.
  const rows = await db.getAllAsync<Row>('SELECT * FROM DailyPick ORDER BY rowid');
  const toChoice = (row: Row): Choice => ({ id: row.quoteId, round: row.quoteRound });

  const saved = rows.find((row) => row.date === date);
  const savedChoice = saved && toChoice(saved);
  const quote = keepOrChoose(ids.quotes, savedChoice, rows.map(toChoice), random);

  if (quote !== savedChoice) {
    await db.runAsync(
      'INSERT OR REPLACE INTO DailyPick (date, quoteId, quoteRound) VALUES (?, ?, ?)',
      date,
      quote.id,
      quote.round
    );
  }
  return quote.id;
}

async function weeklyPick(db: PicksDatabase, week: string, ids: ContentIds, random?: () => number) {
  type Row = {
    weekStartDate: string;
    scriptureId: string;
    scriptureRound: number;
    lessonId: string;
    lessonRound: number;
  };
  const rows = await db.getAllAsync<Row>('SELECT * FROM WeeklyPick ORDER BY rowid');
  const toScripture = (row: Row): Choice => ({ id: row.scriptureId, round: row.scriptureRound });
  const toLesson = (row: Row): Choice => ({ id: row.lessonId, round: row.lessonRound });

  const saved = rows.find((row) => row.weekStartDate === week);
  const savedScripture = saved && toScripture(saved);
  const savedLesson = saved && toLesson(saved);
  const scripture = keepOrChoose(ids.scriptures, savedScripture, rows.map(toScripture), random);
  const lesson = keepOrChoose(ids.lessons, savedLesson, rows.map(toLesson), random);

  if (scripture !== savedScripture || lesson !== savedLesson) {
    await db.runAsync(
      `INSERT OR REPLACE INTO WeeklyPick
        (weekStartDate, scriptureId, scriptureRound, lessonId, lessonRound) VALUES (?, ?, ?, ?, ?)`,
      week,
      scripture.id,
      scripture.round,
      lesson.id,
      lesson.round
    );
  }
  return { scriptureId: scripture.id, lessonId: lesson.id };
}

let queue: Promise<unknown> = Promise.resolve();

/**
 * Returns what to show at this moment, saving it the first time. Calls run one
 * at a time, so opening the app at midnight cannot save two different picks.
 */
export function getPicks(
  db: PicksDatabase,
  now: Date,
  ids: ContentIds,
  random?: () => number
): Promise<PickIds> {
  const result = queue.then(async () => ({
    quoteId: await dailyPick(db, dateKey(now), ids, random),
    ...(await weeklyPick(db, weekKey(now), ids, random)),
  }));
  queue = result.catch(() => undefined);
  return result;
}
