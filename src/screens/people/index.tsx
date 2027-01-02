import { router } from 'expo-router';
import { StyleSheet } from 'react-native';

import { AppText } from '@/components/app-text';
import { Button } from '@/components/button';
import { Card } from '@/components/card';
import { PressScale } from '@/components/press-scale';
import { Screen } from '@/components/screen';
import type { Database } from '@/db/migrate';
import { useLive } from '@/db/use-live';
import { lastContactText, rhythmText } from '@/people/rhythm';
import { allPeople, todaysPeople } from '@/people/store';
import { colors, radius, spacing } from '@/theme';

import { PersonActions } from './person-actions';

const load = async (db: Database) => ({
  today: await todaysPeople(db),
  people: await allPeople(db),
});

export function People() {
  const { data, now, failed } = useLive(load);

  return (
    <Screen>
      {failed && !data && <AppText>Your people didn’t load. Go back and try again.</AppText>}
      {data?.people.length === 0 && (
        <Card label="People">
          <AppText variant="heading">Who matters to you?</AppText>
          <AppText>
            Add the people you want to stay close to. Heedwell suggests at most two a day.
          </AppText>
        </Card>
      )}
      {data && data.today.length > 0 && (
        <Card label="Catch up today">
          {data.today.map((person) => (
            <PersonActions key={person.id} person={person} now={now} />
          ))}
        </Card>
      )}
      {data && data.people.length > 0 && (
        <Card label="Everyone">
          {data.people.map((person) => (
            <PressScale
              key={person.id}
              accessibilityHint="Opens this person to edit"
              onPress={() => router.push({ pathname: '/people/form', params: { id: person.id } })}
              style={styles.row}>
              <AppText variant="strong">{person.name}</AppText>
              <AppText variant="label">
                {rhythmText(person.rhythmDays)}. {lastContactText(person, now)}
              </AppText>
            </PressScale>
          ))}
        </Card>
      )}
      {data && (
        <Button variant="primary" title="Add someone" onPress={() => router.push('/people/form')} />
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  row: {
    backgroundColor: colors.recess,
    borderWidth: 1,
    borderColor: colors.hairline,
    borderRadius: radius.md,
    borderCurve: 'continuous',
    paddingHorizontal: spacing.md,
    paddingVertical: 12,
    gap: spacing.xs,
  },
});
