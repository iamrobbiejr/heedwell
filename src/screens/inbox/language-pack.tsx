import { useSQLiteContext } from 'expo-sqlite';
import { useEffect, useState } from 'react';

import { transcribePending } from '@/captures';
import { downloadSpeechModel, speechSupport } from '@/captures/speech';
import { retryTranscripts } from '@/captures/store';
import { AppText } from '@/components/app-text';
import { Button } from '@/components/button';
import { Card } from '@/components/card';
import { dataChanged } from '@/db/use-live';

/**
 * Shown when recordings have no text. If the phone has since gained a language
 * pack, it retries them. Otherwise it offers the download, when there is one.
 */
export function LanguagePack() {
  const db = useSQLiteContext();
  const [locale, setLocale] = useState<string | null>(null);
  const [asked, setAsked] = useState(false);

  useEffect(() => {
    let open = true;
    const check = async () => {
      const support = await speechSupport();
      if (!open) return;
      if (support.status === 'downloadable') setLocale(support.locale);
      if (support.status === 'ready') {
        await retryTranscripts(db);
        dataChanged();
        transcribePending(db);
      }
    };
    check().catch((error) => console.warn('Could not check speech to text', error));
    return () => {
      open = false;
    };
  }, [db]);

  if (!locale) return null;

  const download = async () => {
    setAsked(true);
    try {
      if (!(await downloadSpeechModel(locale))) return;
      await retryTranscripts(db);
      dataChanged();
      transcribePending(db);
    } catch (error) {
      console.warn('Could not download the language pack', error);
      setAsked(false);
    }
  };

  return (
    <Card label="Speech to text">
      <AppText>
        {asked
          ? 'Your phone is getting the language pack. Open the Inbox again in a few minutes.'
          : 'Your phone needs a language pack to turn recordings into text. Your recordings aren’t sent anywhere for this.'}
      </AppText>
      {!asked && <Button variant="inset" title={`Get the pack (${locale})`} onPress={download} />}
    </Card>
  );
}
