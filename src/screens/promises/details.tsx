import { router } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useCallback, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { getCapture } from '@/captures/store';
import { AppText } from '@/components/app-text';
import { Button } from '@/components/button';
import { Card } from '@/components/card';
import { haptics } from '@/components/haptics';
import { PlayButton } from '@/components/play-button';
import { Screen } from '@/components/screen';
import type { Database } from '@/db/migrate';
import { dataChanged, useLive } from '@/db/use-live';
import { clearDelivered, syncReminders } from '@/promises/reminders';
import { completePromise, getPromise, isWaiting, mustChoose, snoozePromise } from '@/promises/store';
import { promiseStatus } from '@/promises/wording';
import { spacing } from '@/theme';

import { Choices } from './choices';

const leave = () => (router.canGoBack() ? router.back() : router.replace('/'));

export function PromiseDetailsScreen({ id }: { id: number }) {
  const db = useSQLiteContext();
  const load = useCallback(
    async (database: Database) => {
      const promise = await getPromise(database, id);
      const capture = promise?.captureId ? await getCapture(database, promise.captureId) : null;
      return { promise, mediaUri: capture?.mediaUri };
    },
    [id]
  );
  const { data, now, failed } = useLive(load);
  const [problem, setProblem] = useState(false);

  if (failed && !data) {
    return (
      <Screen>
        <AppText>This promise didn’t load. Go back and try again.</AppText>
      </Screen>
    );
  }
  if (!data) return <Screen />;

  const { promise, mediaUri } = data;
  if (!promise || promise.status !== 'open') {
    return (
      <Screen>
        <Card label="Promise">
          <AppText variant="heading">
            {promise?.status === 'done' ? 'You did this one' : 'This is no longer on your list'}
          </AppText>
          {promise && <AppText>{promise.title}</AppText>}
        </Card>
      </Screen>
    );
  }

  const settled = async (leaving: boolean) => {
    haptics.saved();
    dataChanged();
    void syncReminders(db);
    clearDelivered(id).catch(() => {});
    if (leaving) leave();
  };

  const run = (change: () => Promise<unknown>) => async () => {
    setProblem(false);
    try {
      await change();
      await settled(true);
    } catch (error) {
      console.error('Could not change the promise', error);
      setProblem(true);
    }
  };
  const done = run(() => completePromise(db, id));

  return (
    <Screen>
      <Card label={promiseStatus(promise, now)}>
        <AppText variant="heading" selectable>
          {promise.title}
        </AppText>
        {promise.note !== '' && <AppText selectable>{promise.note}</AppText>}
        {mediaUri && <PlayButton mediaUri={mediaUri} />}
      </Card>

      {mustChoose(promise) ? (
        <Choices promise={promise} onDone={done} onSettled={settled} />
      ) : (
        <View style={styles.actions}>
          <Button variant="primary" title="Done" onPress={done} />
          {isWaiting(promise, now) && (
            <Button
              title="Snooze 1 hour"
              detail={promise.snoozeCount === 0 ? 'You can do this twice' : 'This is the last one'}
              onPress={run(() => snoozePromise(db, id, promise.remindAt))}
            />
          )}
          <Button
            title="Edit"
            onPress={() => router.push({ pathname: '/promises/form', params: { id } })}
          />
        </View>
      )}
      {problem && <AppText accessibilityLiveRegion="polite">That didn’t save. Try again.</AppText>}
    </Screen>
  );
}

const styles = StyleSheet.create({ actions: { gap: spacing.sm } });
