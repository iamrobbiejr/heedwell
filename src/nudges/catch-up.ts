import type { Database } from '@/db/migrate';
import { dataChanged } from '@/db/use-live';
import { refreshHints } from '@/hints/store';
import { syncReminders } from '@/promises/reminders';

/** Run on opening, on returning, and after a change to people, hints or settings. */
export async function catchUp(db: Database) {
  try {
    if (await refreshHints(db)) dataChanged();
  } catch (error) {
    console.error('Could not refresh the hints', error);
  }
  await syncReminders(db);
}
