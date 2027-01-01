import type { Database } from '@/db/migrate';

export const SNOOZE_MS = 60 * 60 * 1000;
export const MAX_SNOOZES = 2;

/** Named so it cannot be confused with JavaScript's own Promise. */
export type PromiseItem = {
  id: number;
  captureId: number | null;
  title: string;
  note: string;
  /** The date and time agreed. */
  dueAt: number;
  /** When the next reminder comes: `dueAt`, or later once snoozed. */
  remindAt: number;
  snoozeCount: number;
  status: 'open' | 'done' | 'dropped';
};

export type PromiseDetails = Pick<PromiseItem, 'title' | 'note' | 'dueAt'>;

/** After two snoozes the only ways on are: do it, pick a new date, or drop it. */
export const mustChoose = (promise: PromiseItem) => promise.snoozeCount >= MAX_SNOOZES;

export const isWaiting = (promise: PromiseItem, now: number) => promise.remindAt <= now;

export async function addPromise(
  db: Database,
  { title, note, dueAt }: PromiseDetails,
  captureId: number | null
) {
  const result = await db.runAsync(
    'INSERT INTO Promise (captureId, title, note, dueAt, remindAt) VALUES (?, ?, ?, ?, ?)',
    captureId,
    title.trim(),
    note.trim(),
    dueAt,
    dueAt
  );
  if (captureId !== null) {
    await db.runAsync(`UPDATE Capture SET status = 'promise' WHERE id = ?`, captureId);
  }
  return result.lastInsertRowId;
}

/** Keeps the snoozes already used, and does nothing once a choice is due. */
export async function editPromise(
  db: Database,
  id: number,
  { title, note, dueAt }: PromiseDetails
) {
  const result = await db.runAsync(
    `UPDATE Promise SET title = ?, note = ?,
        remindAt = CASE WHEN dueAt = ? THEN remindAt ELSE ? END, dueAt = ?
      WHERE id = ? AND status = 'open' AND snoozeCount < ${MAX_SNOOZES}`,
    title.trim(),
    note.trim(),
    dueAt,
    dueAt,
    dueAt,
    id
  );
  return result.changes > 0;
}

/**
 * `remindAt` names the reminder being answered. Each reminder can be snoozed once,
 * so a tap the phone delivers twice does not use up both snoozes.
 */
export async function snoozePromise(db: Database, id: number, remindAt: number, now = Date.now()) {
  const result = await db.runAsync(
    `UPDATE Promise SET snoozeCount = snoozeCount + 1, remindAt = ?
      WHERE id = ? AND status = 'open' AND remindAt = ? AND snoozeCount < ${MAX_SNOOZES}`,
    now + SNOOZE_MS,
    id,
    remindAt
  );
  return result.changes > 0;
}

export async function completePromise(db: Database, id: number) {
  await db.runAsync(`UPDATE Promise SET status = 'done' WHERE id = ? AND status = 'open'`, id);
}

/** A fresh start: a new date and two new snoozes. */
export async function movePromise(db: Database, id: number, dueAt: number) {
  await db.runAsync(
    `UPDATE Promise SET dueAt = ?, remindAt = ?, snoozeCount = 0 WHERE id = ? AND status = 'open'`,
    dueAt,
    dueAt,
    id
  );
}

export async function dropPromise(db: Database, id: number) {
  await db.runAsync(`UPDATE Promise SET status = 'dropped' WHERE id = ? AND status = 'open'`, id);
}

export function getPromise(db: Database, id: number) {
  return db.getFirstAsync<PromiseItem>('SELECT * FROM Promise WHERE id = ?', id);
}

/** Soonest reminder first. */
export function openPromises(db: Database) {
  return db.getAllAsync<PromiseItem>(
    `SELECT * FROM Promise WHERE status = 'open' ORDER BY remindAt, id`
  );
}
