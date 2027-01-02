import { useSQLiteContext } from 'expo-sqlite';
import { useEffect } from 'react';
import { AppState } from 'react-native';

import { transcribePending } from '@/captures';
import { hasAudio } from '@/captures/media';
import { recoverRecordings } from '@/captures/store';
import { dataChanged } from '@/db/use-live';
import { catchUp as catchUpNudges } from '@/nudges/catch-up';
// Importing the widget registers its latest layout with the phone.
import '@/widgets/record-widget';

/** Picks up what was left unfinished, on opening and each time the app returns. */
export function StartUp() {
  const db = useSQLiteContext();

  useEffect(() => {
    const catchUp = () => {
      transcribePending(db);
      void catchUpNudges(db);
    };

    recoverRecordings(db, hasAudio)
      .then(dataChanged)
      .catch((error) => console.error('Could not recover recordings', error))
      .finally(catchUp);
    const subscription = AppState.addEventListener('change', (status) => {
      if (status === 'active') catchUp();
    });
    return () => subscription.remove();
  }, [db]);

  return null;
}
