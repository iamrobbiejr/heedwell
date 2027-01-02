import type { Database } from '@/db/migrate';

import { choose, type Choice } from './choose';
import { dateKey, weekKey } from './dates';

export type ContentIds = {
  quotes: readonly string[];
  words: readonly string[];
  scriptures: readonly string[];
  lessons: readonly string[];
};

export type PickIds = { quoteId: string; wordId: string; scriptureId: string; lessonId: string };

/** Keeps the saved entry while it still exists in the app, otherwise chooses a new one. */
function keepOrChoose(
  ids: readonly string[],
  saved: Choice | undefined,
  history: readonly Choice[],
  random?: () => number
): Choice {
  return saved && ids.includes(saved.id) ? saved : choose(ids, history, random);
}

async function dailyPick(
  db: Database,
  kind: 'quote' | 'word',
  date: string,
  ids: readonly string[],
  random?: () => number
) {
  const table = kind === 'quote' ? 'DailyPick' : 'DailyWord';
  type Row = Choice & { date: string };
  // INSERT OR REPLACE gives a row a new rowid, so rowid order is the order shown.
  const rows = await db.getAllAsync<Row>(
    `SELECT date, ${kind}Id AS id, ${kind}Round AS round FROM ${table} ORDER BY rowid`
  );
  const saved = rows.find((row) => row.date === date);
  const pick = keepOrChoose(ids, saved, rows, random);

  if (pick !== saved) {
    await db.runAsync(
      `INSERT OR REPLACE INTO ${table} (date, ${kind}Id, ${kind}Round) VALUES (?, ?, ?)`,
      date,
      pick.id,
      pick.round
    );
  }
  return pick.id;
}

async function weeklyPick(db: Database, week: string, ids: ContentIds, random?: () => number) {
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
  db: Database,
  now: Date,
  ids: ContentIds,
  random?: () => number
): Promise<PickIds> {
  const result = queue.then(async () => ({
    quoteId: await dailyPick(db, 'quote', dateKey(now), ids.quotes, random),
    wordId: await dailyPick(db, 'word', dateKey(now), ids.words, random),
    ...(await weeklyPick(db, weekKey(now), ids, random)),
  }));
  queue = result.catch(() => undefined);
  return result;
}
