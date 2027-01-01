import { Linking } from 'react-native';

import { AppText } from '@/components/app-text';
import { Button } from '@/components/button';
import { Card } from '@/components/card';
import { Screen } from '@/components/screen';
import type { Database } from '@/db/migrate';
import { useLive } from '@/db/use-live';
import { remindersAllowed } from '@/promises/reminders';
import { openPromises } from '@/promises/store';
import { isForToday } from '@/promises/wording';

import { PromiseRow } from './promise-row';

const load = async (db: Database) => ({
  promises: await openPromises(db),
  // Not knowing is no reason to hide the list or to raise an alarm.
  allowed: await remindersAllowed().catch(() => true),
});

export function Promises() {
  const { data, now, failed } = useLive(load);
  if (failed && !data) {
    return (
      <Screen>
        <AppText>Your promises didn’t load. Go back and try again.</AppText>
      </Screen>
    );
  }
  if (!data) return <Screen />;

  const today = data.promises.filter((promise) => isForToday(promise, now));
  const later = data.promises.filter((promise) => !isForToday(promise, now));

  return (
    <Screen>
      {data.promises.length === 0 && (
        <Card label="Promises">
          <AppText variant="heading">Nothing waiting on you</AppText>
          <AppText>Sort something in your Inbox as a promise and it shows here.</AppText>
        </Card>
      )}
      {data.promises.length > 0 && !data.allowed && (
        <Card label="Reminders are off">
          <AppText>Heedwell can’t remind you until notifications are on for it.</AppText>
          <Button
            variant="inset"
            title="Open settings"
            onPress={() => void Linking.openSettings()}
          />
        </Card>
      )}
      {today.length > 0 && (
        <Card label="Today">
          {today.map((promise) => (
            <PromiseRow key={promise.id} promise={promise} now={now} />
          ))}
        </Card>
      )}
      {later.length > 0 && (
        <Card label="Later">
          {later.map((promise) => (
            <PromiseRow key={promise.id} promise={promise} now={now} />
          ))}
        </Card>
      )}
    </Screen>
  );
}
