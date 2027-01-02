import { useAudioRecorderState, type AudioRecorder } from 'expo-audio';
import { StyleSheet, View } from 'react-native';
import Animated, { useReducedMotion } from 'react-native-reanimated';

import { AppText } from '@/components/app-text';
import { gradients, radius } from '@/theme';

const SIZE = 200;
const SILENCE_DB = -50;

const clock = (ms: number) => {
  const seconds = Math.floor(ms / 1000);
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;
};

/** The ring grows with the voice, so it is clear the phone can hear it. */
export function LevelRing({ recorder }: { recorder: AudioRecorder }) {
  const state = useAudioRecorderState(recorder, 100);
  const reducedMotion = useReducedMotion();
  const level = Math.min(1, Math.max(0, 1 - (state.metering ?? SILENCE_DB) / SILENCE_DB));

  return (
    <View style={styles.area}>
      <Animated.View
        style={[
          styles.ring,
          {
            opacity: 0.35 + level * 0.65,
            transform: [{ scale: reducedMotion ? 1 : 0.7 + level * 0.3 }],
            transitionProperty: ['opacity', 'transform'],
            transitionDuration: 120,
            transitionTimingFunction: 'linear',
          },
        ]}
      />
      <AppText variant="title" style={styles.time} accessibilityRole="timer">
        {clock(state.durationMillis)}
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  area: { width: SIZE, height: SIZE, alignItems: 'center', justifyContent: 'center' },
  ring: {
    position: 'absolute',
    width: SIZE,
    height: SIZE,
    borderRadius: radius.full,
    backgroundImage: gradients.glassTinted,
  },
  time: { fontVariant: ['tabular-nums'] },
});
