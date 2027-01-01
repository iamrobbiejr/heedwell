import { router } from 'expo-router';

import { AppText } from '@/components/app-text';
import { Button } from '@/components/button';
import { Card } from '@/components/card';
import type { Database } from '@/db/migrate';
import { useLive } from '@/db/use-live';
import { openPromises } from '@/promises/store';
import { isForToday } from '@/promises/wording';
import { PromiseRow } from '@/screens/promises/promise-row';

const load = (db: Database) => openPromises(db);

export function TodayCard() {
  const { data: promises, now, failed } = useLive(load);
  const today = promises?.filter((promise) => isForToday(promise, now)) ?? [];
  const later = (promises?.length ?? 0) - today.length;

  return (
    <Card label="Today">
      {failed && !promises && <AppText variant="heading">Your promises didn’t load</AppText>}
      {promises && today.length === 0 && (
        <AppText variant="heading">Nothing waiting on you</AppText>
      )}
      {today.map((promise) => (
        <PromiseRow key={promise.id} promise={promise} now={now} />
      ))}
      {later > 0 && (
        <Button
          variant="inset"
          title={`See all promises (${today.length + later})`}
          onPress={() => router.push('/promises')}
        />
      )}
    </Card>
  );
}
