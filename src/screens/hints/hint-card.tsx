import { useSQLiteContext } from 'expo-sqlite';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { deleteMedia } from '@/captures/media';
import { AppText } from '@/components/app-text';
import { Button } from '@/components/button';
import { CaptureMedia } from '@/components/capture-media';
import { Card } from '@/components/card';
import { confirm } from '@/components/confirm';
import { DateTimeField } from '@/components/date-time-field';
import { haptics } from '@/components/haptics';
import { dataChanged } from '@/db/use-live';
import { actBy, dayFromKey } from '@/hints/schedule';
import { deleteHint, finishHint, keepForOccasion, skipHint, type Hint } from '@/hints/store';
import { catchUp } from '@/nudges/catch-up';
import { addDays, dateKey } from '@/picks/dates';
import { spacing } from '@/theme';

const dayText = (key: string) =>
  dayFromKey(key).toLocaleDateString(undefined, { weekday: 'short', day: 'numeric', month: 'long' });

function statusText(hint: Hint) {
  if (hint.status === 'done') return 'Done';
  if (hint.status === 'suggested') return `A good time for this, until ${dayText(actBy(hint))}`;
  if (hint.occasionDate) return `Kept for ${dayText(hint.occasionDate)}`;
  return 'Waiting for a good moment';
}

const unnamed: Record<Hint['type'], string> = {
  voice: 'A recording without text',
  image: 'A picture without a note',
  text: 'An empty hint',
};

export function HintCard({ hint }: { hint: Hint }) {
  const db = useSQLiteContext();
  const [date, setDate] = useState<Date | null>(null);
  const [problem, setProblem] = useState(false);

  const save = (change: () => Promise<void>) => async () => {
    setProblem(false);
    try {
      await change();
    } catch (error) {
      console.error('Could not change the hint', error);
      setProblem(true);
      return;
    }
    setDate(null);
    haptics.saved();
    dataChanged();
    void catchUp(db);
  };

  const remove = async () => {
    const message = 'This removes it from Heedwell for good.';
    if (!(await confirm('Delete this hint?', message, 'Delete'))) return;
    await save(async () => {
      await deleteHint(db, hint);
      deleteMedia(hint.mediaUri);
    })();
  };

  return (
    <Card label={statusText(hint)}>
      <AppText variant="strong" selectable>
        {hint.title || unnamed[hint.type]}
      </AppText>
      <CaptureMedia {...hint} />
      {date ? (
        <>
          <DateTimeField label="Which day is it for?" mode="date" value={date} onChange={setDate} />
          <AppText variant="label">It comes up 5 days before.</AppText>
          <View style={styles.row}>
            <Button
              variant="inset"
              style={styles.action}
              title="Keep for this day"
              onPress={save(() => keepForOccasion(db, hint.id, dateKey(date)))}
            />
            <Button variant="inset" style={styles.action} title="Back" onPress={() => setDate(null)} />
          </View>
        </>
      ) : (
        <View style={styles.row}>
          {hint.status !== 'done' && (
            <>
              <Button
                variant="inset"
                style={styles.action}
                title="Done"
                onPress={save(() => finishHint(db, hint.id))}
              />
              {hint.status === 'suggested' && (
                <Button
                  variant="inset"
                  style={styles.action}
                  title="Skip"
                  onPress={save(() => skipHint(db, hint.id))}
                />
              )}
              <Button
                variant="inset"
                style={styles.action}
                title={hint.occasionDate ? 'Change the day' : 'Keep for an occasion'}
                onPress={() =>
                  setDate(hint.occasionDate ? dayFromKey(hint.occasionDate) : addDays(new Date(), 14))
                }
              />
            </>
          )}
          <Button variant="inset" style={styles.action} title="Delete" onPress={remove} />
        </View>
      )}
      {problem && <AppText accessibilityLiveRegion="polite">That didn’t save. Try again.</AppText>}
    </Card>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  action: { flexGrow: 1, paddingHorizontal: 12 },
});
