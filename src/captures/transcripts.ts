import type { Database } from '@/db/migrate';

import { pendingTranscripts, saveTranscript, setTranscript } from './store';
import type { SpeechSupport } from './speech';

type Speech = {
  support: () => Promise<SpeechSupport>;
  transcribe: (mediaUri: string, locale: string) => Promise<string>;
  onChange: () => void;
};

let running: Promise<void> | null = null;

/**
 * Works through the recordings waiting for text, one at a time. Whatever goes
 * wrong only changes the transcript state: the recording and its row stay.
 */
export function processTranscripts(db: Database, speech: Speech): Promise<void> {
  running ??= (async () => {
    for (;;) {
      const [capture] = await pendingTranscripts(db);
      if (!capture) return;
      try {
        const support = await speech.support();
        if (support.status === 'ready' && capture.mediaUri) {
          await saveTranscript(db, capture.id, await speech.transcribe(capture.mediaUri, support.locale));
        } else {
          await setTranscript(db, capture.id, 'unavailable');
        }
      } catch (error) {
        console.warn('Could not transcribe a recording', error);
        await setTranscript(db, capture.id, 'failed');
      }
      speech.onChange();
    }
  })().finally(() => {
    running = null;
  });
  return running;
}
