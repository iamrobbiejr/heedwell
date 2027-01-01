import { StyleSheet, type StyleProp, type ViewStyle } from 'react-native';

import { AppText } from '@/components/app-text';
import { PressScale } from '@/components/press-scale';
import { colors, radius, shadows, spacing } from '@/theme';

/** One `primary` per screen at most. Use `inset` on top of a card. */
export function Button({
  title,
  detail,
  variant = 'secondary',
  disabled = false,
  onPress,
  style,
}: {
  title: string;
  detail?: string;
  variant?: 'primary' | 'secondary' | 'inset';
  disabled?: boolean;
  onPress: () => void;
  style?: StyleProp<ViewStyle>;
}) {
  return (
    <PressScale
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={[styles.button, styles[variant], disabled && styles.disabled, style]}>
      <AppText variant={disabled ? 'body' : 'strong'} style={styles.title}>
        {title}
      </AppText>
      {detail && (
        <AppText variant="label" style={styles.title}>
          {detail}
        </AppText>
      )}
    </PressScale>
  );
}

const styles = StyleSheet.create({
  button: {
    minHeight: 48,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.md,
    paddingVertical: 10,
    borderRadius: radius.md,
    borderCurve: 'continuous',
    borderWidth: 1,
    borderColor: 'transparent',
  },
  primary: { backgroundColor: colors.cobalt, boxShadow: shadows.card },
  secondary: { backgroundColor: colors.navy, borderColor: colors.hairline },
  inset: { backgroundColor: colors.noir },
  // Colours instead of opacity, which PressScale sets.
  disabled: { backgroundColor: 'transparent', borderColor: colors.hairline, boxShadow: 'none' },
  title: { textAlign: 'center' },
});
