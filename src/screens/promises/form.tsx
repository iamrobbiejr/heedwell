import { router, Stack } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useEffect, useState } from 'react';
import { StyleSheet } from 'react-native';

import { getCapture } from '@/captures/store';
import { AppText } from '@/components/app-text';
import { Button } from '@/components/button';
import { Card } from '@/components/card';
import { DateTimeField } from '@/components/date-time-field';
import { haptics } from '@/components/haptics';
import { Screen } from '@/components/screen';
import { TextField } from '@/components/text-field';
import { dataChanged } from '@/db/use-live';
import { askForReminders, clearDelivered, syncReminders } from '@/promises/reminders';
import { addPromise, editPromise, getPromise, type PromiseDetails } from '@/promises/store';
import { defaultDueAt, splitCapture } from '@/promises/wording';

/** Makes a promise from a capture, or edits one. */
export function PromiseForm({ captureId, promiseId }: { captureId?: number; promiseId?: number }) {
  const db = useSQLiteContext();
  const [details, setDetails] = useState<PromiseDetails | null>(null);
  const [problem, setProblem] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let open = true;
    const load = async (): Promise<PromiseDetails> => {
      const promise = promiseId ? await getPromise(db, promiseId) : null;
      if (promise) return { title: promise.title, note: promise.note, dueAt: promise.dueAt };
      const capture = captureId ? await getCapture(db, captureId) : null;
      return { ...splitCapture(capture?.text ?? ''), dueAt: defaultDueAt(new Date()) };
    };
    load().then(
      (loaded) => open && setDetails(loaded),
      (error) => {
        console.error('Could not open the promise', error);
        if (open) setProblem('This didn’t open. Go back and try again.');
      }
    );
    return () => {
      open = false;
    };
  }, [db, captureId, promiseId]);

  const change = (changes: Partial<PromiseDetails>) => {
    setProblem(null);
    setDetails((current) => current && { ...current, ...changes });
  };

  const save = async () => {
    if (!details) return;
    if (details.dueAt <= Date.now()) {
      setProblem('That time has passed. Pick a later one.');
      return;
    }
    setSaving(true);
    try {
      if (promiseId) await editPromise(db, promiseId, details);
      else await addPromise(db, details, captureId ?? null);
    } catch (error) {
      console.error('Could not save the promise', error);
      setProblem('That didn’t save. Nothing you typed is lost.');
      setSaving(false);
      return;
    }
    haptics.saved();
    dataChanged();
    // The promise is saved already, so a refusal here only means no reminder.
    await askForReminders().catch((error) => console.warn('Could not ask about reminders', error));
    void syncReminders(db);
    if (promiseId) clearDelivered(promiseId).catch(() => {});
    router.back();
  };

  return (
    <Screen>
      <Stack.Screen options={{ title: promiseId ? 'Edit promise' : 'New promise' }} />
      {details && (
        <>
          <Card label="Promise">
            <TextField
              label="What did you promise?"
              value={details.title}
              onChangeText={(title) => change({ title })}
              autoFocus={details.title === ''}
              multiline
              submitBehavior="blurAndSubmit"
            />
            <TextField
              label="Note (optional)"
              value={details.note}
              onChangeText={(note) => change({ note })}
              multiline
              style={styles.note}
            />
            <DateTimeField
              label="When"
              value={new Date(details.dueAt)}
              onChange={(date) => change({ dueAt: date.getTime() })}
            />
          </Card>
        </>
      )}
      {problem && <AppText accessibilityLiveRegion="polite">{problem}</AppText>}
      {details && (
        <Button
          variant="primary"
          title="Save promise"
          disabled={details.title.trim() === '' || saving}
          onPress={save}
        />
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({ note: { minHeight: 80, textAlignVertical: 'top' } });
