import type { Database } from '@/db/migrate';

export type HintPace = 'often' | 'normal' | 'rarely' | 'off';

export type Settings = {
  /** One notification on days when there is someone to contact. */
  peopleOn: boolean;
  /** Also used for hints kept for an occasion. */
  peopleTime: number;
  checkInOn: boolean;
  checkInTime: number;
  quietOn: boolean;
  quietStart: number;
  quietEnd: number;
  hintPace: HintPace;
  appLock: boolean;
};

export const defaultSettings: Settings = {
  peopleOn: true,
  peopleTime: 9 * 60,
  checkInOn: false,
  checkInTime: 20 * 60,
  quietOn: true,
  quietStart: 22 * 60,
  quietEnd: 7 * 60,
  hintPace: 'normal',
  appLock: false,
};

export async function readSetting<T>(db: Database, key: string): Promise<T | null> {
  const row = await db.getFirstAsync<{ value: string }>(
    'SELECT value FROM Setting WHERE key = ?',
    key
  );
  return row ? (JSON.parse(row.value) as T) : null;
}

export async function writeSetting(db: Database, key: string, value: unknown) {
  await db.runAsync(
    'INSERT OR REPLACE INTO Setting (key, value) VALUES (?, ?)',
    key,
    JSON.stringify(value)
  );
}

export async function getSettings(db: Database): Promise<Settings> {
  const rows = await db.getAllAsync<{ key: string; value: string }>('SELECT * FROM Setting');
  const saved = rows
    .filter(({ key }) => key in defaultSettings)
    .map(({ key, value }) => [key, JSON.parse(value)]);
  return { ...defaultSettings, ...Object.fromEntries(saved) };
}

export async function changeSettings(db: Database, changes: Partial<Settings>) {
  for (const [key, value] of Object.entries(changes)) await writeSetting(db, key, value);
}
