import { useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppText } from '@/components/app-text';
import { Backdrop } from '@/components/backdrop';
import { Card } from '@/components/card';
import { PressScale } from '@/components/press-scale';
import { usePicks } from '@/picks/use-picks';
import { colors, radius, spacing } from '@/theme';

import { DateSwitcher } from './date-switcher';
import { greeting } from './greeting';
import { InboxButton } from './inbox-button';
import { MIC_BUTTON_SPACE, MicButton } from './mic-button';
import { TodayCard } from './today-card';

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

        {picks && (
          <>
            <Card key={picks.quote.id} label="Quote of the day" tinted>
              <AppText variant="quote" selectable>
                {picks.quote.text}
              </AppText>
              <AppText>
                {picks.quote.author}, {picks.quote.source}
              </AppText>
            </Card>

            <Card key={picks.scripture.id} label="Scripture of the week">
              <AppText variant="heading" selectable>
                {picks.scripture.text}
              </AppText>
              <AppText>
                {picks.scripture.reference}, {picks.scripture.translation}
              </AppText>
            </Card>

            <Card key={picks.lesson.id} label="Life lesson of the week">
              <AppText variant="heading">{picks.lesson.title}</AppText>
              <AppText selectable>{picks.lesson.body}</AppText>
              <AppText variant="label">
                {picks.lesson.author}, {picks.lesson.source}
              </AppText>
              <View style={styles.inset}>
                <AppText variant="label">This week</AppText>
                <AppText variant="strong">{picks.lesson.action}</AppText>
              </View>
            </Card>
          </>
        )}

        {failed && (
          <Card label="Quote, scripture and lesson">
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
