import { requestRecordingPermissionsAsync, setAudioModeAsync, useAudioRecorder } from 'expo-audio';
import { useSQLiteContext } from 'expo-sqlite';
import { useEffect, useRef, useState } from 'react';
import { AppState } from 'react-native';

import { transcribePending } from '@/captures';
import { deleteMedia, recordingOptions, toMediaUri } from '@/captures/media';
import { deleteCapture, finishVoiceCapture, setCaptureMedia, startVoiceCapture } from '@/captures/store';
import { haptics } from '@/components/haptics';
import { dataChanged } from '@/db/use-live';

type Status = 'starting' | 'recording' | 'saving' | 'saved' | 'discarded' | 'denied' | 'failed';

/**
 * Starts recording as soon as the screen opens. Leaving the app saves what was
 * said so far. Only `discard` throws a recording away.
 */
export function useRecording() {
  const db = useSQLiteContext();
  const [options] = useState(() => recordingOptions());
  const recorder = useAudioRecorder(options);
  const [status, setStatus] = useState<Status>('starting');
  const [attempt, setAttempt] = useState(0);
  /** Set while there is a recording to save or throw away. */
  const current = useRef<{ id: number; mediaUri: string } | null>(null);
  const closed = useRef(false);

  const end = async (keep: boolean) => {
    const recording = current.current;
    if (!recording) return;
    current.current = null;
    setStatus('saving');
    try {
      await recorder.stop();
    } catch (error) {
      // The file may still be playable, so the capture stays either way.
      console.warn('The recorder did not stop cleanly', error);
    }
    await setAudioModeAsync({ allowsRecording: false }).catch(() => {});
    if (keep) {
      // The browser names its file only once recording stops.
      if (recorder.uri) await setCaptureMedia(db, recording.id, toMediaUri(recorder.uri));
      await finishVoiceCapture(db, recording.id);
      haptics.saved();
      transcribePending(db);
    } else {
      await deleteCapture(db, recording.id);
      deleteMedia(recording.mediaUri);
    }
    dataChanged();
    setStatus(keep ? 'saved' : 'discarded');
  };
  const latestEnd = useRef(end);
  useEffect(() => {
    latestEnd.current = end;
  });

  useEffect(() => {
    closed.current = false;
    const start = async () => {
      const permission = await requestRecordingPermissionsAsync();
      if (closed.current) return;
      if (!permission.granted) {
        setStatus('denied');
        return;
      }
      await setAudioModeAsync({ allowsRecording: true, playsInSilentMode: true });
      await recorder.prepareToRecordAsync();
      if (closed.current) return;
      const mediaUri = toMediaUri(recorder.uri ?? '');
      const id = await startVoiceCapture(db, mediaUri);
      current.current = { id, mediaUri };
      if (closed.current) {
        await latestEnd.current(false);
        return;
      }
      recorder.record();
      haptics.tap();
      setStatus('recording');
    };
    start().catch(async (error) => {
      console.error('Could not start recording', error);
      await latestEnd.current(false).catch(() => {});
      setStatus('failed');
    });
    return () => {
      closed.current = true;
    };
  }, [db, recorder, attempt]);

  useEffect(() => {
    const subscription = AppState.addEventListener('change', (next) => {
      if (next === 'background') void latestEnd.current(true);
    });
    return () => subscription.remove();
  }, []);

  return {
    recorder,
    status,
    save: () => end(true),
    discard: () => end(false),
    retry: () => {
      setStatus('starting');
      setAttempt((count) => count + 1);
    },
  };
}
