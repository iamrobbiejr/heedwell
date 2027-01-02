import type { Database } from '@/db/migrate';

import type { Tables } from './export-page';

/** Read from the database itself, so a table added later cannot be forgotten. */
async function tableNames(db: Database) {
  const rows = await db.getAllAsync<{ name: string }>(
    `SELECT name FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite\\_%' ESCAPE '\\'`
  );
  return rows.map(({ name }) => name).filter((name) => /^[A-Z]\w*$/.test(name));
}

export async function readTables(db: Database): Promise<Tables> {
  const tables: Tables = {};
  for (const name of await tableNames(db)) {
    tables[name] = await db.getAllAsync(`SELECT * FROM "${name}"`);
  }
  return tables;
}

/** All or nothing. Also clears the deleted words from the file itself. */
export async function deleteAllRows(db: Database) {
  const names = await tableNames(db);
  const deletes = names.map((name) => `DELETE FROM "${name}";`).join(' ');
  try {
    await db.execAsync(`BEGIN; PRAGMA defer_foreign_keys = ON; ${deletes} COMMIT;`);
  } catch (error) {
    await db.execAsync('ROLLBACK').catch(() => {});
    throw error;
  }
  await db.execAsync('VACUUM');
  await db.execAsync('PRAGMA wal_checkpoint(TRUNCATE)');
}
