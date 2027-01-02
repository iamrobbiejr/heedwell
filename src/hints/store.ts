import type { Capture } from '@/captures/store';
import type { Database } from '@/db/migrate';
import { dateKey } from '@/picks/dates';
import { getSettings, readSetting, writeSetting } from '@/settings/store';

import { actBy, occasionStarts, randomHintTime } from './schedule';

export type Hint = {
  id: number;
  captureId: number;
  title: string;
  type: Capture['type'];
  mediaUri: string | null;
  createdAt: number;
  /** A day such as 2027-02-14, when kept for an occasion. */
  occasionDate: string | null;
  lastSuggestedAt: number | null;
  /** `suggested` is the one to act on now. */
  status: 'unused' | 'suggested' | 'done';
};

const NEXT_HINT = 'nextHintAt';

export async function addHint(db: Database, captureId: number, title: string) {
  await db.runAsync('INSERT INTO Hint (captureId, title) VALUES (?, ?)', captureId, title.trim());
  await db.runAsync(`UPDATE Capture SET status = 'hint' WHERE id = ?`, captureId);
}

/** The text comes from the capture, so a transcript that arrives late still shows. */
export function allHints(db: Database) {
  return db.getAllAsync<Hint>(
    `SELECT Hint.id, Hint.captureId, Hint.occasionDate, Hint.lastSuggestedAt, Hint.status,
        Capture.type, Capture.mediaUri, Capture.createdAt,
        CASE WHEN Hint.title = '' THEN Capture.text ELSE Hint.title END AS title
      FROM Hint JOIN Capture ON Capture.id = Hint.captureId ORDER BY Hint.id DESC`
  );
}

/** Removes the rows only. The caller removes the recording or picture. */
export async function deleteHint(db: Database, hint: Hint) {
  await db.runAsync('DELETE FROM Hint WHERE id = ?', hint.id);
  await db.runAsync('DELETE FROM Capture WHERE id = ?', hint.captureId);
}

export async function finishHint(db: Database, id: number) {
  await db.runAsync(`UPDATE Hint SET status = 'done' WHERE id = ?`, id);
}

/** Back to waiting. Hints that have not come up yet go first next time. */
export async function skipHint(db: Database, id: number) {
  await db.runAsync(`UPDATE Hint SET status = 'unused', occasionDate = NULL WHERE id = ?`, id);
}

/** Takes the hint out of the surprises until its day is near. */
export async function keepForOccasion(db: Database, id: number, occasionDate: string) {
  await db.runAsync(
    `UPDATE Hint SET status = 'unused', occasionDate = ? WHERE id = ?`,
    occasionDate,
    id
  );
}

export const nextHintAt = (db: Database) => readSetting<number>(db, NEXT_HINT);

/** After the pace changes, the next surprise is drawn again. */
export const redrawNextHint = (db: Database) => writeSetting(db, NEXT_HINT, null);

let running: Promise<unknown> = Promise.resolve();

/**
 * Puts back hints whose time has passed, and brings up the ones that are due.
 * The five days start when the app shows the hint, not when the phone did.
 * Returns whether anything changed.
 */
export function refreshHints(
  db: Database,
  now = new Date(),
  random: () => number = Math.random
): Promise<boolean> {
  const result = running.then(() => refresh(db, now, random));
  running = result.catch(() => {});
  return result;
}

async function refresh(db: Database, now: Date, random: () => number) {
  const today = dateKey(now);
  let changed = false;
  const suggest = async (id: number) => {
    await db.runAsync(
      `UPDATE Hint SET status = 'suggested', lastSuggestedAt = ? WHERE id = ?`,
      now.getTime(),
      id
    );
    changed = true;
  };

  for (const hint of await allHints(db)) {
    const passed = hint.status === 'suggested' ? actBy(hint) < today : false;
    const missed = hint.occasionDate !== null && hint.occasionDate < today;
    if (hint.status !== 'done' && (passed || missed)) {
      await skipHint(db, hint.id);
      changed = true;
    } else if (
      hint.status === 'unused' &&
      hint.occasionDate !== null &&
      dateKey(occasionStarts(hint.occasionDate)) <= today
    ) {
      await suggest(hint.id);
    }
  }

  const settings = await getSettings(db);
  const hints = await allHints(db);
  const waiting = hints.filter((hint) => hint.status === 'unused' && hint.occasionDate === null);
  const surpriseOpen = hints.some(
    (hint) => hint.status === 'suggested' && hint.occasionDate === null
  );
  const next = await nextHintAt(db);

  if (settings.hintPace === 'off' || (waiting.length === 0 && !surpriseOpen)) {
    if (next !== null) await writeSetting(db, NEXT_HINT, null);
    return changed;
  }
  const due = next !== null && next <= now.getTime();
  if (due && !surpriseOpen && waiting.length > 0) {
    const fresh = waiting.filter((hint) => hint.lastSuggestedAt === null);
    const choice = fresh.length
      ? fresh[Math.floor(random() * fresh.length)]
      : waiting.reduce((a, b) => (a.lastSuggestedAt! <= b.lastSuggestedAt! ? a : b));
    await suggest(choice.id);
  }
  if (next === null || due) {
    await writeSetting(db, NEXT_HINT, randomHintTime(now, settings.hintPace, settings, random));
  }
  return changed;
}
