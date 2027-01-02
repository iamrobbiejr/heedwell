import { Directory, File, Paths } from 'expo-file-system';
import { shareAsync } from 'expo-sharing';

import { deleteAllMedia, hasAudio, toFileUri } from '@/captures/media';
import type { Database } from '@/db/migrate';
import { dateKey } from '@/picks/dates';
import { clearReminders } from '@/promises/reminders';

import { exportPage } from './export-page';
import { deleteAllRows, readTables } from './tables';

const exportsFolder = () => new Directory(Paths.cache, 'Exports');

function clearExports() {
  const folder = exportsFolder();
  if (folder.exists) folder.delete();
}

/** Makes the file on the phone and opens the share menu. The person chooses where it goes. */
export async function exportEverything(db: Database, now = new Date()) {
  clearExports();
  const folder = exportsFolder();
  folder.create({ intermediates: true });
  const file = new File(folder, `heedwell-${dateKey(now)}.html`);
  file.create();
  const readMedia = async (mediaUri: string) =>
    hasAudio(mediaUri) ? new File(toFileUri(mediaUri)).base64() : null;
  for await (const piece of exportPage(await readTables(db), readMedia, now)) {
    if (piece) await file.write(piece, { append: true });
  }
  await shareAsync(file.uri, {
    mimeType: 'text/html',
    UTI: 'public.html',
    dialogTitle: 'Save your Heedwell export',
  });
}

export async function deleteEverything(db: Database) {
  const captures = await db.getAllAsync<{ mediaUri: string | null }>('SELECT mediaUri FROM Capture');
  await deleteAllRows(db);
  deleteAllMedia(captures.map(({ mediaUri }) => mediaUri));
  clearExports();
  // Pictures that arrived from another app pass through here.
  const shared = new Directory(Paths.cache, 'expo-sharing');
  if (shared.exists) shared.delete();
  await clearReminders();
}
