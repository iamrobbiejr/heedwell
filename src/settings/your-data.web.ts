import type { Database } from '@/db/migrate';
import { dateKey } from '@/picks/dates';

import { exportPage } from './export-page';
import { deleteAllRows, readTables } from './tables';

/** The browser preview downloads the page, without recordings and pictures. */
export async function exportEverything(db: Database, now = new Date()) {
  const pieces: string[] = [];
  for await (const piece of exportPage(await readTables(db), async () => null, now)) {
    pieces.push(piece);
  }
  const link = document.createElement('a');
  link.href = URL.createObjectURL(new Blob(pieces, { type: 'text/html' }));
  link.download = `heedwell-${dateKey(now)}.html`;
  link.click();
}

export const deleteEverything = deleteAllRows;
