import { router } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useState } from 'react';
import { StyleSheet } from 'react-native';

import { addTextCapture } from '@/captures/store';
import { AppText } from '@/components/app-text';
import { Button } from '@/components/button';
import { haptics } from '@/components/haptics';
import { Screen } from '@/components/screen';
import { TextField } from '@/components/text-field';
import { dataChanged } from '@/db/use-live';
import { colors } from '@/theme';

export function TypeCapture() {
  const db = useSQLiteContext();
  const [text, setText] = useState('');
  const [state, setState] = useState<'editing' | 'saving' | 'failed'>('editing');

  const save = async () => {
    setState('saving');
    try {
      await addTextCapture(db, text);
    } catch (error) {
      console.error('Could not save the capture', error);
      setState('failed');
      return;
    }
    haptics.saved();
    dataChanged();
    router.dismissTo({ pathname: '/', params: { saved: String(Date.now()) } });
  };

  return (
    <Screen>
      <TextField
        label="What did they ask for, or say they like?"
        value={text}
        onChangeText={setText}
        autoFocus
        multiline
        style={styles.input}
      />
      {state === 'failed' && <AppText>That didn’t save. Your words are still here.</AppText>}
      <Button
        variant="primary"
        title="Save to Inbox"
        disabled={text.trim() === '' || state === 'saving'}
        onPress={save}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  input: { minHeight: 140, textAlignVertical: 'top', backgroundColor: colors.navy },
});
