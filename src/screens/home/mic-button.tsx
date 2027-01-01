import { SymbolView } from 'expo-symbols';
import { useEffect, useState } from 'react';
import { AccessibilityInfo, StyleSheet, View } from 'react-native';
import Animated, { FadeIn, FadeOut } from 'react-native-reanimated';

import { AppText } from '@/components/app-text';
import { PressScale } from '@/components/press-scale';
import { colors, motion, radius, shadows, spacing } from '@/theme';

const MESSAGE = 'Voice capture is coming next.';
const SIZE = 68;

/** Space the scrolling content needs below it to clear the button. */
export const MIC_BUTTON_SPACE = SIZE + spacing.xl;

/** Always visible. Recording arrives with capture in Milestone 2. */
export function MicButton({ bottom }: { bottom: number }) {
  const [taps, setTaps] = useState(0);

  useEffect(() => {
    if (taps === 0) return;
    AccessibilityInfo.announceForAccessibility(MESSAGE);
    const timer = setTimeout(() => setTaps(0), 2500);
    return () => clearTimeout(timer);
  }, [taps]);

  return (
    <View style={[styles.container, { bottom: bottom + spacing.md }]}>
      {taps > 0 && (
        <Animated.View
          entering={FadeIn.duration(motion.fade)}
          exiting={FadeOut.duration(motion.fade)}
          style={styles.message}>
          <AppText variant="strong">{MESSAGE}</AppText>
        </Animated.View>
      )}
      <PressScale
        accessibilityLabel="Record something to remember"
        onPress={() => setTaps((count) => count + 1)}
        style={styles.button}>
        <SymbolView
          name={{ ios: 'mic.fill', android: 'mic', web: 'mic' }}
          size={30}
          tintColor={colors.white}
        />
      </PressScale>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    left: 0,
    right: 0,
    alignItems: 'center',
    gap: spacing.sm,
    pointerEvents: 'box-none',
  },
  button: {
    width: SIZE,
    height: SIZE,
    borderRadius: radius.full,
    backgroundColor: colors.cobalt,
    boxShadow: shadows.floating,
    alignItems: 'center',
    justifyContent: 'center',
  },
  message: {
    backgroundColor: colors.noir,
    borderColor: colors.hairline,
    borderWidth: 1,
    borderRadius: radius.md,
    borderCurve: 'continuous',
    boxShadow: shadows.floating,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    pointerEvents: 'none',
  },
});
