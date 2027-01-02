import { router } from 'expo-router';
import { StyleSheet } from 'react-native';

import { AppText } from '@/components/app-text';
import { PressScale } from '@/components/press-scale';
import type { PromiseItem } from '@/promises/store';
import { promiseStatus } from '@/promises/wording';
import { colors, radius, spacing } from '@/theme';

export function PromiseRow({ promise, now }: { promise: PromiseItem; now: number }) {
  return (
    <PressScale
      accessibilityHint="Opens this promise"
      onPress={() => router.push({ pathname: '/promises/[id]', params: { id: promise.id } })}
      style={styles.row}>
      <AppText variant="strong" numberOfLines={3}>
        {promise.title}
      </AppText>
      <AppText variant="label">{promiseStatus(promise, now)}</AppText>
    </PressScale>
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
