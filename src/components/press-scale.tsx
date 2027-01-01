import { useState } from 'react';
import { Pressable, type PressableProps, type StyleProp, type ViewStyle } from 'react-native';
import Animated, { cubicBezier, useReducedMotion } from 'react-native-reanimated';

import { motion } from '@/theme';

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);
const easeOut = cubicBezier(0.23, 1, 0.32, 1);

/** Shrinks slightly and dims while pressed. With reduced motion on, it only dims. */
export function PressScale({
  style,
  ...props
}: Omit<PressableProps, 'style' | 'onPressIn' | 'onPressOut'> & { style?: StyleProp<ViewStyle> }) {
  const [pressed, setPressed] = useState(false);
  const reducedMotion = useReducedMotion();

  return (
    <AnimatedPressable
      accessibilityRole="button"
      {...props}
      onPressIn={() => setPressed(true)}
      onPressOut={() => setPressed(false)}
      style={[
        style,
        {
          opacity: pressed ? 0.8 : 1,
          transform: [{ scale: pressed && !reducedMotion ? 0.95 : 1 }],
          transitionProperty: ['opacity', 'transform'],
          transitionDuration: motion.press,
          transitionTimingFunction: easeOut,
        },
      ]}
    />
  );
}
