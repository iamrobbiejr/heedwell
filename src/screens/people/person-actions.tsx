import { useSQLiteContext } from 'expo-sqlite';
import { useState } from 'react';
import { Linking, StyleSheet, View } from 'react-native';

import { AppText } from '@/components/app-text';
import { Button } from '@/components/button';
import { haptics } from '@/components/haptics';
import { dataChanged } from '@/db/use-live';
import { catchUp } from '@/nudges/catch-up';
import { lastContactText } from '@/people/rhythm';
import { markContacted, SNOOZE_DAYS, snoozePerson, type Person } from '@/people/store';
import { colors, radius, spacing } from '@/theme';

/** Someone to contact today. Calls and messages open the phone's own apps. */
export function PersonActions({ person, now }: { person: Person; now: number }) {
  const db = useSQLiteContext();
  const [problem, setProblem] = useState<string | null>(null);

  const open = async (scheme: 'tel' | 'sms') => {
    setProblem(null);
    try {
      await Linking.openURL(`${scheme}:${person.phone.replace(/[^\d+*#]/g, '')}`);
    } catch (error) {
      console.warn('Could not open the phone’s app', error);
      setProblem('This phone couldn’t open that.');
    }
  };

  const save = (change: () => Promise<void>) => async () => {
    try {
      await change();
    } catch (error) {
      console.error('Could not update the person', error);
      setProblem('That didn’t save. Try again.');
      return;
    }
    haptics.saved();
    dataChanged();
    void catchUp(db);
  };

  return (
    <View style={styles.person}>
      <View>
        <AppText variant="strong">{person.name}</AppText>
        <AppText variant="label">{lastContactText(person, now)}</AppText>
      </View>
      <View style={styles.row}>
        {person.phone !== '' && (
          <>
            <Button variant="inset" style={styles.action} title="Call" onPress={() => open('tel')} />
            <Button
              variant="inset"
              style={styles.action}
              title="Message"
              onPress={() => open('sms')}
            />
          </>
        )}
        <Button
          variant="inset"
          style={styles.action}
          title="Mark contacted"
          onPress={save(() => markContacted(db, person.id))}
        />
        <Button
          variant="inset"
          style={styles.action}
          title={`Snooze ${SNOOZE_DAYS} days`}
          onPress={save(() => snoozePerson(db, person.id))}
        />
      </View>
      {problem && <AppText accessibilityLiveRegion="polite">{problem}</AppText>}
    </View>
  );
}

const styles = StyleSheet.create({
  person: {
    gap: spacing.sm,
    backgroundColor: colors.recess,
    borderWidth: 1,
    borderColor: colors.hairline,
    borderRadius: radius.md,
    borderCurve: 'continuous',
    padding: 12,
  },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  action: { flexGrow: 1, paddingHorizontal: 12 },
});
