import { DatabaseSync } from 'node:sqlite';

import type { Database } from './migrate';

/** For tests only. Runs the real SQL against an in-memory SQLite database. */
export function openTestDatabase(): Database {
  const db = new DatabaseSync(':memory:');
  return {
    execAsync: async (sql: string) => db.exec(sql),
    getAllAsync: async (sql: string, ...params: string[]) => db.prepare(sql).all(...params),
    getFirstAsync: async (sql: string, ...params: string[]) => db.prepare(sql).get(...params) ?? null,
    runAsync: async (sql: string, ...params: (string | number | null)[]) => {
      const { changes, lastInsertRowid } = db.prepare(sql).run(...params);
      return { changes: Number(changes), lastInsertRowId: Number(lastInsertRowid) };
    },
  } as unknown as Database;
}
