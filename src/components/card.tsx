import type { PropsWithChildren } from 'react';
import { StyleSheet } from 'react-native';
import Animated, { FadeIn } from 'react-native-reanimated';

import { AppText } from '@/components/app-text';
import { colors, gradients, motion, radius, shadows, spacing } from '@/theme';

/** Give it a `key` that changes with its content, so new content fades in. */
export function Card({
  label,
  tinted = false,
  children,
}: PropsWithChildren<{ label: string; tinted?: boolean }>) {
  return (
    <Animated.View entering={FadeIn.duration(motion.fade)} style={[styles.card, tinted && styles.tinted]}>
      <AppText variant="label" accessibilityRole="header">
        {label}
      </AppText>
      {children}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundImage: gradients.glass,
    borderColor: colors.hairline,
    borderWidth: 1,
    borderRadius: radius.lg,
    borderCurve: 'continuous',
    boxShadow: shadows.glass,
    padding: spacing.md,
    gap: spacing.sm,
  },
  tinted: { backgroundImage: gradients.glassTinted },
});
