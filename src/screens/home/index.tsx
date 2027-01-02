import { useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppText } from '@/components/app-text';
import { Backdrop } from '@/components/backdrop';
import { Card } from '@/components/card';
import { ExpandableCard } from '@/components/expandable-card';
import { PressScale } from '@/components/press-scale';
import { usePicks } from '@/picks/use-picks';
import { colors, radius, spacing } from '@/theme';

import { DateSwitcher } from './date-switcher';
import { greeting } from './greeting';
import { HintCard } from './hint-card';
import { InboxButton } from './inbox-button';
import { MIC_BUTTON_SPACE, MicButton } from './mic-button';
import { PeopleCard } from './people-card';
import { Places } from './places';
import { TodayCard } from './today-card';

const capitalise = (word: string) => word.charAt(0).toUpperCase() + word.slice(1);

/** `saved` changes each time a capture is saved, and brings up the message. */
export function Home({ saved }: { saved?: string }) {
  const insets = useSafeAreaInsets();
  const [dayOffset, setDayOffset] = useState(0);
  const { now, picks, failed, refresh } = usePicks(dayOffset);

  return (
    <View style={styles.screen}>
      <Backdrop variant="home" />
      <ScrollView
        contentContainerStyle={[
          styles.content,
          {
            paddingTop: insets.top + spacing.lg,
            paddingBottom: insets.bottom + MIC_BUTTON_SPACE + spacing.md,
            paddingLeft: insets.left + spacing.md,
            paddingRight: insets.right + spacing.md,
          },
        ]}>
        <View style={styles.header}>
          <View style={styles.greeting}>
            <AppText>
              {now.toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'long' })}
            </AppText>
            <AppText variant="title" accessibilityRole="header">
              {greeting(now)}
            </AppText>
          </View>
          <InboxButton />
        </View>

        <TodayCard />
        <PeopleCard />
        <HintCard />
        <Places />

        {picks && (
          <>
            <ExpandableCard
              key={picks.quote.id}
              label="Quote of the day"
              summary={picks.quote.text}
              startOpen
              tinted>
              <AppText variant="quote" selectable>
                {picks.quote.text}
              </AppText>
              <AppText>
                {picks.quote.author}, {picks.quote.source}
              </AppText>
              <View style={styles.inset}>
                <AppText variant="label">What it may be saying</AppText>
                <AppText variant="strong">{picks.quote.meaning}</AppText>
              </View>
            </ExpandableCard>

            <ExpandableCard
              key={picks.word.id}
              label="Word of the day"
              summary={capitalise(picks.word.word)}>
              <View>
                <AppText variant="quote" selectable>
                  {capitalise(picks.word.word)}
                </AppText>
                <AppText variant="label">{picks.word.partOfSpeech}</AppText>
              </View>
              <AppText variant="strong">{picks.word.meaning}</AppText>
              <View style={styles.inset}>
                <AppText variant="label">In a sentence</AppText>
                <AppText variant="strong">{picks.word.example}</AppText>
              </View>
            </ExpandableCard>

            <ExpandableCard
              key={picks.scripture.id}
              label="Scripture of the week"
              summary={picks.scripture.reference}>
              <AppText variant="heading" selectable>
                {picks.scripture.text}
              </AppText>
              <AppText>
                {picks.scripture.reference}, {picks.scripture.translation}
              </AppText>
            </ExpandableCard>

            <ExpandableCard
              key={picks.lesson.id}
              label="Life lesson of the week"
              summary={picks.lesson.title}>
              <AppText variant="heading">{picks.lesson.title}</AppText>
              <AppText selectable>{picks.lesson.body}</AppText>
              <AppText variant="label">
                {picks.lesson.author}, {picks.lesson.source}
              </AppText>
              <View style={styles.inset}>
                <AppText variant="label">This week</AppText>
                <AppText variant="strong">{picks.lesson.action}</AppText>
              </View>
            </ExpandableCard>
          </>
        )}

        {failed && (
          <Card label="Quote, word, scripture and lesson">
            <AppText variant="heading">These didn’t load</AppText>
            <PressScale onPress={refresh} style={styles.inset}>
              <AppText variant="strong">Try again</AppText>
            </PressScale>
          </Card>
        )}

        {__DEV__ && <DateSwitcher now={now} offset={dayOffset} onChange={setDayOffset} />}
      </ScrollView>

      <MicButton bottom={insets.bottom} saved={saved} />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.noir },
  content: { gap: spacing.md, width: '100%', maxWidth: 640, alignSelf: 'center' },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingHorizontal: spacing.xs,
    paddingBottom: spacing.xs,
  },
  greeting: { flex: 1 },
  inset: {
    backgroundColor: colors.recess,
    borderWidth: 1,
    borderColor: colors.hairline,
    borderRadius: radius.md,
    borderCurve: 'continuous',
    paddingHorizontal: spacing.md,
    paddingVertical: 12,
    marginTop: spacing.xs,
  },
});
