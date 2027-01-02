import { router } from 'expo-router';

import { inboxCaptures } from '@/captures/store';
import { AppText } from '@/components/app-text';
import { Button } from '@/components/button';
import { Card } from '@/components/card';
import { Screen } from '@/components/screen';
import { useLive } from '@/db/use-live';

import { CaptureCard } from './capture-card';
import { LanguagePack } from './language-pack';

export function Inbox() {
  const { data: captures, now, failed } = useLive(inboxCaptures);

  return (
    <Screen>
      {failed && !captures && <AppText>The Inbox didn’t load. Close it and open it again.</AppText>}
      {captures?.some((capture) => capture.transcript === 'unavailable') && <LanguagePack />}
      {captures?.length === 0 && (
        <Card label="Inbox">
          <AppText variant="heading">All sorted</AppText>
          <AppText>Anything you record, type or share lands here until you sort it.</AppText>
        </Card>
      )}
      {captures?.map((capture) => (
        <CaptureCard key={capture.id} capture={capture} now={now} />
      ))}
      {captures && <Button title="See saved hints" onPress={() => router.push('/hints')} />}
    </Screen>
  );
}
