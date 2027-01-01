import type { Database } from '@/db/migrate';
import { dataChanged } from '@/db/use-live';

import { toFileUri } from './media';
import { speechSupport, transcribe } from './speech';
import { processTranscripts } from './transcripts';

/** Safe to call at any time. It does nothing when no recording is waiting. */
export function transcribePending(db: Database) {
  processTranscripts(db, {
    support: speechSupport,
    transcribe: (mediaUri, locale) => transcribe(toFileUri(mediaUri), locale),
    onChange: dataChanged,
  }).catch((error) => console.error('Could not work through the recordings', error));
}
