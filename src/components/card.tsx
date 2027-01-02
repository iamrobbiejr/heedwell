import type { PropsWithChildren } from 'react';
import { StyleSheet } from 'react-native';
import Animated, { FadeIn } from 'react-native-reanimated';

import { AppText } from '@/components/app-text';
import { colors, gradients, motion, radius, shadows, spacing } from '@/theme';

/** Give it a `key` that changes with its content, so new content fades in. */
export function Card({ label, children }: PropsWithChildren<{ label: string }>) {
  return (
    <Animated.View entering={FadeIn.duration(motion.fade)} style={cardStyles.card}>
      <AppText variant="label" accessibilityRole="header">
        {label}
      </AppText>
      {children}
    </Animated.View>
  );
}

export const cardStyles = StyleSheet.create({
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
