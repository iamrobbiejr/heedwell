import { useSQLiteContext } from 'expo-sqlite';
import { useEffect, useState } from 'react';
import { AppState } from 'react-native';

import type { Database } from './migrate';

const listeners = new Set<() => void>();

/** Call after saving something, so every open screen shows it. */
export function dataChanged() {
  listeners.forEach((listener) => listener());
}

/**
 * Loads data and keeps it current: after `dataChanged`, on returning to the app,
 * and every half minute, because promises become due while a screen is open.
 * `load` must keep the same identity between renders.
 */
export function useLive<T>(load: (db: Database) => Promise<T>) {
  const db = useSQLiteContext();
  const [state, setState] = useState<{ data?: T; now: number; failed: boolean }>(() => ({
    now: Date.now(),
    failed: false,
  }));

  useEffect(() => {
    let latest = 0;
    const reload = () => {
      const request = ++latest;
      load(db).then(
        (data) => {
          if (request === latest) setState({ data, now: Date.now(), failed: false });
        },
        (error) => {
          console.error('Could not load', error);
          if (request === latest) setState((state) => ({ ...state, failed: true }));
        }
      );
    };

    reload();
    listeners.add(reload);
    const timer = setInterval(reload, 30_000);
    const subscription = AppState.addEventListener('change', (status) => {
      if (status === 'active') reload();
    });
    return () => {
      latest = -1;
      listeners.delete(reload);
      clearInterval(timer);
      subscription.remove();
    };
  }, [db, load]);

  return state;
}
