import { migrate, type Database } from '@/db/migrate';
import { openTestDatabase } from '@/db/test-database';
import { addHint, allHints, deleteHint } from '@/hints/store';

import { matchLocale } from './locale';
import {
  addTextCapture,
  finishVoiceCapture,
  getCapture,
  inboxCaptures,
  inboxCount,
  recoverRecordings,
  retryTranscripts,
  saveTranscript,
  setCaptureText,
  startVoiceCapture,
} from './store';
import { processTranscripts } from './transcripts';

let db: Database;
beforeEach(async () => {
  db = openTestDatabase();
  await migrate(db);
});

async function record(mediaUri = 'Audio/a.m4a') {
  const id = await startVoiceCapture(db, mediaUri);
  await finishVoiceCapture(db, id);
  return id;
}
const ready = async () => ({ status: 'ready' as const, locale: 'en-US' });

it('adds recordings and typed notes to the Inbox, newest first', async () => {
  await startVoiceCapture(db, 'Audio/still-recording.m4a', 3);
  const voice = await startVoiceCapture(db, 'Audio/a.m4a', 1);
  await finishVoiceCapture(db, voice);
  const typed = await addTextCapture(db, '  Likes peonies ', 2);
  expect((await inboxCaptures(db)).map(({ id }) => id)).toEqual([typed, voice]);
  expect(await inboxCount(db)).toBe(2);
  expect((await getCapture(db, typed))?.text).toBe('Likes peonies');
});

it('recovers a recording cut short when its audio exists, and clears it when not', async () => {
  const kept = await startVoiceCapture(db, 'Audio/kept.m4a');
  await startVoiceCapture(db, 'Audio/empty.m4a');
  await recoverRecordings(db, (mediaUri) => mediaUri === 'Audio/kept.m4a');
  expect(await inboxCaptures(db)).toMatchObject([{ id: kept, mediaUri: 'Audio/kept.m4a' }]);
});

it('fills in the text when transcription works', async () => {
  const id = await record();
  const onChange = jest.fn();
  await processTranscripts(db, { support: ready, transcribe: async () => ' Fix the tap. ', onChange });
  expect(await getCapture(db, id)).toMatchObject({ text: 'Fix the tap.', transcript: 'done' });
  expect(onChange).toHaveBeenCalledTimes(1);
});

it('never loses a capture when transcription fails, and carries on with the next', async () => {
  const warn = jest.spyOn(console, 'warn').mockImplementation(() => {});
  const bad = await record('Audio/bad.m4a');
  const good = await record('Audio/good.m4a');
  await processTranscripts(db, {
    support: ready,
    transcribe: async (mediaUri) => {
      if (mediaUri === 'Audio/bad.m4a') throw new Error('no');
      return 'Good';
    },
    onChange: () => {},
  });
  expect(await getCapture(db, bad)).toMatchObject({
    status: 'inbox',
    mediaUri: 'Audio/bad.m4a',
    transcript: 'failed',
  });
  expect(await getCapture(db, good)).toMatchObject({ text: 'Good' });
  warn.mockRestore();
});

it('keeps the recording when the phone cannot transcribe, and can try again later', async () => {
  const id = await record();
  const transcribe = jest.fn(async () => 'Words');
  const onChange = () => {};
  await processTranscripts(db, {
    support: async () => ({ status: 'unsupported' }),
    transcribe,
    onChange,
  });
  expect(transcribe).not.toHaveBeenCalled();
  expect(await getCapture(db, id)).toMatchObject({ status: 'inbox', transcript: 'unavailable' });

  await retryTranscripts(db);
  await processTranscripts(db, { support: ready, transcribe, onChange });
  expect(await getCapture(db, id)).toMatchObject({ text: 'Words' });
});

it('never replaces typed words with a transcript', async () => {
  const id = await record();
  await setCaptureText(db, id, 'My own words');
  await saveTranscript(db, id, 'Something else');
  expect((await getCapture(db, id))?.text).toBe('My own words');
});

it('shows a transcript that arrives after a recording became a hint', async () => {
  const id = await record();
  await addHint(db, id, '');
  await saveTranscript(db, id, 'Loves that blue scarf');
  const [hint] = await allHints(db);
  expect(hint).toMatchObject({ title: 'Loves that blue scarf', mediaUri: 'Audio/a.m4a' });
  expect(await inboxCount(db)).toBe(0);
  await deleteHint(db, hint);
  expect(await allHints(db)).toEqual([]);
  expect(await getCapture(db, id)).toBeNull();
});

it('picks the closest language the phone has', () => {
  expect(matchLocale('en-ZW', ['fr-FR', 'en-GB', 'en-US'])).toBe('en-US');
  expect(matchLocale('en-GB', ['en-US', 'en_GB'])).toBe('en_GB');
  expect(matchLocale('pt-PT', ['en-US', 'pt-BR'])).toBe('pt-BR');
  expect(matchLocale('sn-ZW', ['en-US'])).toBeUndefined();
});
