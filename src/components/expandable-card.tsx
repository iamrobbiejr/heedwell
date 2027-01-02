import { SymbolView } from 'expo-symbols';
import { useState, type PropsWithChildren } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { FadeIn, LinearTransition } from 'react-native-reanimated';

import { AppText } from '@/components/app-text';
import { cardStyles } from '@/components/card';
import { PressScale } from '@/components/press-scale';
import { colors, motion, spacing } from '@/theme';

/** A card that opens and closes when its top is tapped. Closed, it shows only `summary`. */
export function ExpandableCard({
  label,
  summary,
  startOpen = false,
  tinted = false,
  children,
}: PropsWithChildren<{ label: string; summary: string; startOpen?: boolean; tinted?: boolean }>) {
  const [open, setOpen] = useState(startOpen);

  return (
    <Animated.View
      entering={FadeIn.duration(motion.fade)}
      layout={LinearTransition.duration(motion.fade)}
      style={[cardStyles.card, tinted && cardStyles.tinted, styles.card]}>
      <PressScale
        accessibilityLabel={`${label}, ${summary}`}
        accessibilityState={{ expanded: open }}
        aria-expanded={open}
        onPress={() => setOpen(!open)}
        style={styles.header}>
        <View style={styles.headerText}>
          <AppText variant="label">{label}</AppText>
          {!open && (
            <AppText variant="heading" numberOfLines={1}>
              {summary}
            </AppText>
          )}
        </View>
        <Animated.View
          style={{
            transform: [{ rotate: open ? '180deg' : '0deg' }],
            transitionProperty: 'transform',
            transitionDuration: motion.fade,
          }}>
          <SymbolView
            name={{ ios: 'chevron.down', android: 'keyboard_arrow_down', web: 'keyboard_arrow_down' }}
            size={22}
            tintColor={colors.silver}
          />
        </Animated.View>
      </PressScale>
      {open && (
        <Animated.View entering={FadeIn.duration(motion.fade)} style={styles.content}>
          {children}
        </Animated.View>
      )}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  // The header fills the card's edges, so the whole top is easy to tap.
  card: { padding: 0, gap: 0 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    minHeight: 48,
    paddingHorizontal: spacing.md,
    paddingVertical: 12,
  },
  headerText: { flex: 1, gap: spacing.xs },
  content: { gap: spacing.sm, paddingHorizontal: spacing.md, paddingBottom: spacing.md },
});
