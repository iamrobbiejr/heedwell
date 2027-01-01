import type { Database } from '@/db/migrate';

export type Hint = { id: number; captureId: number; title: string; mediaUri: string | null; createdAt: number };

export async function addHint(db: Database, captureId: number, title: string) {
  await db.runAsync('INSERT INTO Hint (captureId, title) VALUES (?, ?)', captureId, title.trim());
  await db.runAsync(`UPDATE Capture SET status = 'hint' WHERE id = ?`, captureId);
}

/** The text comes from the capture, so a transcript that arrives late still shows. */
export function allHints(db: Database) {
  return db.getAllAsync<Hint>(
    `SELECT Hint.id, Hint.captureId, Capture.mediaUri, Capture.createdAt,
        CASE WHEN Hint.title = '' THEN Capture.text ELSE Hint.title END AS title
      FROM Hint JOIN Capture ON Capture.id = Hint.captureId ORDER BY Hint.id DESC`
  );
}

/** Removes the rows only. The caller removes the recording. */
export async function deleteHint(db: Database, hint: Hint) {
  await db.runAsync('DELETE FROM Hint WHERE id = ?', hint.id);
  await db.runAsync('DELETE FROM Capture WHERE id = ?', hint.captureId);
}
