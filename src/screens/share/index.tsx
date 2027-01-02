import { router } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useEffect, useState } from 'react';
import { StyleSheet } from 'react-native';

import { clearShared, readShared, type Shared } from '@/captures/incoming-share';
import { deleteMedia, savePicture } from '@/captures/media';
import { addPictureCapture, addTextCapture } from '@/captures/store';
import { AppText } from '@/components/app-text';
import { Button } from '@/components/button';
import { Picture } from '@/components/capture-media';
import { Card } from '@/components/card';
import { haptics } from '@/components/haptics';
import { Screen } from '@/components/screen';
import { TextField } from '@/components/text-field';
import { dataChanged } from '@/db/use-live';

/** Pictures or text from another app, with an optional note. */
export function ShareCapture() {
  const db = useSQLiteContext();
  const [shared, setShared] = useState<Shared | null>(null);
  const [text, setText] = useState('');
  const [state, setState] = useState<'editing' | 'saving' | 'failed' | 'unreadable'>('editing');

  useEffect(() => {
    let open = true;
    readShared().then(
      (next) => {
        if (!open) return;
        setShared(next);
        setText(next.text);
        if (next.text === '' && next.pictures.length === 0) setState('unreadable');
      },
      (error) => {
        console.error('Could not read what was shared', error);
        if (open) setState('unreadable');
      }
    );
    return () => {
      open = false;
    };
  }, []);

  const close = (saved?: boolean) => {
    clearShared();
    router.dismissTo({ pathname: '/', params: saved ? { saved: String(Date.now()) } : {} });
  };

  const save = async () => {
    if (!shared) return;
    setState('saving');
    const copies: string[] = [];
    try {
      // Every copy is made before anything is saved, so a failure can start again cleanly.
      for (const { uri, mimeType } of shared.pictures) copies.push(await savePicture(uri, mimeType));
      for (const mediaUri of copies) await addPictureCapture(db, mediaUri, text);
      if (copies.length === 0) await addTextCapture(db, text);
    } catch (error) {
      console.error('Could not save what was shared', error);
      copies.forEach(deleteMedia);
      setState('failed');
      return;
    }
    haptics.saved();
    dataChanged();
    close(true);
  };

  if (state === 'unreadable') {
    return (
      <Screen>
        <Card label="Nothing to save">
          <AppText variant="heading">That didn’t come through</AppText>
          <AppText>Heedwell can keep pictures and text. Try sharing it again.</AppText>
        </Card>
        <Button title="Close" onPress={() => close()} />
      </Screen>
    );
  }
  if (!shared) return <Screen />;

  const hasPictures = shared.pictures.length > 0;
  return (
    <Screen>
      {hasPictures && (
        <Card label={shared.pictures.length === 1 ? 'Picture' : `${shared.pictures.length} pictures`}>
          {shared.pictures.map(({ uri }) => (
            <Picture key={uri} uri={uri} />
          ))}
        </Card>
      )}
      <TextField
        label={hasPictures ? 'Note (optional)' : 'Text'}
        value={text}
        onChangeText={setText}
        multiline
        style={styles.input}
      />
      {state === 'failed' && (
        <AppText accessibilityLiveRegion="polite">That didn’t save. Try again.</AppText>
      )}
      <Button
        variant="primary"
        title="Save to Inbox"
        disabled={state === 'saving' || (!hasPictures && text.trim() === '')}
        onPress={save}
      />
      <Button title="Don’t save" onPress={() => close()} />
    </Screen>
  );
}

const styles = StyleSheet.create({ input: { minHeight: 96, textAlignVertical: 'top' } });
