import type { Database } from '@/db/migrate';

export type Transcript =
  /** Typed or a picture, so there is nothing to transcribe. */
  | 'none'
  | 'pending'
  | 'done'
  | 'failed'
  /** This phone has no on-device speech model for the language. */
  | 'unavailable';

export type Capture = {
  id: number;
  type: 'voice' | 'text' | 'image';
  text: string;
  /** Path inside the app's document folder. The folder itself can move on iOS. */
  mediaUri: string | null;
  createdAt: number;
  status: 'recording' | 'inbox' | 'promise' | 'hint';
  transcript: Transcript;
};

/** Saved before recording starts, so a recording cut short can still be found. */
export async function startVoiceCapture(db: Database, mediaUri: string, now = Date.now()) {
  const result = await db.runAsync(
    `INSERT INTO Capture (type, mediaUri, createdAt, status, transcript)
      VALUES ('voice', ?, ?, 'recording', 'pending')`,
    mediaUri,
    now
  );
  return result.lastInsertRowId;
}

export async function finishVoiceCapture(db: Database, id: number) {
  await db.runAsync(`UPDATE Capture SET status = 'inbox' WHERE id = ? AND status = 'recording'`, id);
}

export async function setCaptureMedia(db: Database, id: number, mediaUri: string) {
  await db.runAsync('UPDATE Capture SET mediaUri = ? WHERE id = ?', mediaUri, id);
}

export async function addTextCapture(db: Database, text: string, now = Date.now()) {
  const result = await db.runAsync(
    `INSERT INTO Capture (type, text, createdAt, status, transcript)
      VALUES ('text', ?, ?, 'inbox', 'none')`,
    text.trim(),
    now
  );
  return result.lastInsertRowId;
}

export async function addPictureCapture(
  db: Database,
  mediaUri: string,
  note: string,
  now = Date.now()
) {
  const result = await db.runAsync(
    `INSERT INTO Capture (type, text, mediaUri, createdAt, status, transcript)
      VALUES ('image', ?, ?, ?, 'inbox', 'none')`,
    note.trim(),
    mediaUri,
    now
  );
  return result.lastInsertRowId;
}

/** Recordings that were still running when the phone closed the app. Run once, on opening. */
export async function recoverRecordings(db: Database, hasAudio: (mediaUri: string) => boolean) {
  const rows = await db.getAllAsync<Capture>(`SELECT * FROM Capture WHERE status = 'recording'`);
  for (const row of rows) {
    if (row.mediaUri && hasAudio(row.mediaUri)) await finishVoiceCapture(db, row.id);
    else await db.runAsync('DELETE FROM Capture WHERE id = ?', row.id);
  }
}

export function inboxCaptures(db: Database) {
  return db.getAllAsync<Capture>(
    `SELECT * FROM Capture WHERE status = 'inbox' ORDER BY createdAt DESC, id DESC`
  );
}

export async function inboxCount(db: Database) {
  const row = await db.getFirstAsync<{ count: number }>(
    `SELECT COUNT(*) AS count FROM Capture WHERE status = 'inbox'`
  );
  return row?.count ?? 0;
}

export function getCapture(db: Database, id: number) {
  return db.getFirstAsync<Capture>('SELECT * FROM Capture WHERE id = ?', id);
}

export async function setCaptureText(db: Database, id: number, text: string) {
  await db.runAsync('UPDATE Capture SET text = ? WHERE id = ?', text, id);
}

/** Removes the row only. The caller removes the recording or picture. */
export async function deleteCapture(db: Database, id: number) {
  await db.runAsync('DELETE FROM Capture WHERE id = ?', id);
}

export function pendingTranscripts(db: Database) {
  return db.getAllAsync<Capture>(
    `SELECT * FROM Capture WHERE transcript = 'pending' AND status != 'recording' ORDER BY id`
  );
}

/** Never replaces words the person has already typed. */
export async function saveTranscript(db: Database, id: number, text: string) {
  await db.runAsync(
    `UPDATE Capture SET transcript = 'done', text = CASE WHEN text = '' THEN ? ELSE text END WHERE id = ?`,
    text.trim(),
    id
  );
}

export async function setTranscript(db: Database, id: number, transcript: Transcript) {
  await db.runAsync('UPDATE Capture SET transcript = ? WHERE id = ?', transcript, id);
}

/** After a speech model is added, everything that missed out gets another go. */
export async function retryTranscripts(db: Database) {
  await db.runAsync(
    `UPDATE Capture SET transcript = 'pending' WHERE transcript IN ('failed', 'unavailable')`
  );
}
