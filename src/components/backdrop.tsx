import { StyleSheet, View } from 'react-native';

import { colors, gradients } from '@/theme';

/** The soft light behind the glass. `inner` starts plain, to meet the header above it. */
export function Backdrop({ variant = 'inner' }: { variant?: keyof typeof gradients.backdrop }) {
  return <View style={[styles.fill, { backgroundImage: gradients.backdrop[variant] }]} />;
}

const styles = StyleSheet.create({
  fill: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    backgroundColor: colors.noir,
    pointerEvents: 'none',
  },
});
