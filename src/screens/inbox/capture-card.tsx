import { router } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { transcribePending } from '@/captures';
import { deleteMedia } from '@/captures/media';
import { deleteCapture, setCaptureText, setTranscript, type Capture } from '@/captures/store';
import { AppText } from '@/components/app-text';
import { Button } from '@/components/button';
import { CaptureMedia } from '@/components/capture-media';
import { Card } from '@/components/card';
import { confirm } from '@/components/confirm';
import { haptics } from '@/components/haptics';
import { TextField } from '@/components/text-field';
import { dataChanged } from '@/db/use-live';
import { addHint } from '@/hints/store';
import { catchUp } from '@/nudges/catch-up';
import { askForReminders } from '@/promises/reminders';
import { whenText } from '@/promises/wording';
import { spacing } from '@/theme';

const transcriptNotes: Partial<Record<Capture['transcript'], string>> = {
  pending: 'Turning this into text',
  failed: 'This couldn’t be turned into text. The recording is safe.',
  unavailable: 'The recording is safe. You can type what it says.',
};

export function CaptureCard({ capture, now }: { capture: Capture; now: number }) {
  const db = useSQLiteContext();
  // Until something is typed, a transcript that arrives late still appears.
  const [draft, setDraft] = useState<string | null>(null);
  const text = draft ?? capture.text;
  const note = text === '' ? transcriptNotes[capture.transcript] : undefined;

  const change = (value: string) => {
    setDraft(value);
    setCaptureText(db, capture.id, value).catch((error) =>
      console.error('Could not save the text', error)
    );
  };

  const keepAsHint = async () => {
    await addHint(db, capture.id, text);
    haptics.saved();
    dataChanged();
    // The hint is saved already, so a refusal here only means no nudge.
    await askForReminders().catch((error) => console.warn('Could not ask about reminders', error));
    void catchUp(db);
  };

  const remove = async () => {
    const message = {
      voice: 'This removes the text and the recording from your phone.',
      image: 'This removes the picture and your note from Heedwell.',
      text: 'This removes it from your phone.',
    }[capture.type];
    if (!(await confirm('Delete this?', message, 'Delete'))) return;
    await deleteCapture(db, capture.id);
    deleteMedia(capture.mediaUri);
    dataChanged();
  };

  return (
    <Card label={whenText(capture.createdAt, now)}>
      <CaptureMedia {...capture} />
      {note && <AppText accessibilityLiveRegion="polite">{note}</AppText>}
      {capture.transcript === 'failed' && text === '' && (
        <Button
          variant="inset"
          title="Try again"
          onPress={async () => {
            await setTranscript(db, capture.id, 'pending');
            dataChanged();
            transcribePending(db);
          }}
        />
      )}
      <TextField
        label={capture.type === 'image' ? 'Note' : 'Text'}
        value={text}
        onChangeText={change}
        multiline
      />
      <View style={styles.row}>
        <Button
          variant="inset"
          style={styles.action}
          title="Promise"
          onPress={() =>
            router.push({ pathname: '/promises/form', params: { captureId: capture.id } })
          }
        />
        <Button variant="inset" style={styles.action} title="Hint" onPress={keepAsHint} />
        <Button variant="inset" style={styles.action} title="Delete" onPress={remove} />
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm, marginTop: spacing.xs },
  action: { flexGrow: 1, paddingHorizontal: spacing.sm },
});
