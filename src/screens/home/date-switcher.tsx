import { StyleSheet, View } from 'react-native';

import { AppText } from '@/components/app-text';
import { PressScale } from '@/components/press-scale';
import { daysUntilNextMonday } from '@/picks/dates';
import { colors, radius, spacing } from '@/theme';

/** Development only. Picks made on a future date are saved and shown again on that date. */
export function DateSwitcher({
  now,
  offset,
  onChange,
}: {
  now: Date;
  offset: number;
  onChange: (offset: number) => void;
}) {
  const choices: [string, number][] = [
    ['Today', 0],
    ['Next day', offset + 1],
    ['Next Monday', offset + daysUntilNextMonday(now)],
  ];
  return (
    <View style={styles.row}>
      {choices.map(([label, value]) => (
        <PressScale key={label} onPress={() => onChange(value)} style={styles.button}>
          <AppText variant="label">{label}</AppText>
        </PressScale>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: spacing.sm },
  button: {
    minHeight: 44,
    justifyContent: 'center',
    paddingHorizontal: spacing.md,
    borderRadius: radius.full,
    borderWidth: 1,
    borderColor: colors.hairline,
  },
});
