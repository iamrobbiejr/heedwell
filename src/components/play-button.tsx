import { setAudioModeAsync, useAudioPlayer, useAudioPlayerStatus } from 'expo-audio';
import { SymbolView } from 'expo-symbols';
import { StyleSheet } from 'react-native';

import { toFileUri } from '@/captures/media';
import { AppText } from '@/components/app-text';
import { PressScale } from '@/components/press-scale';
import { colors, radius, spacing } from '@/theme';

const clock = (seconds: number) =>
  `${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, '0')}`;

export function PlayButton({ mediaUri }: { mediaUri: string }) {
  const player = useAudioPlayer(toFileUri(mediaUri));
  const status = useAudioPlayerStatus(player);
  const started = status.playing || status.currentTime > 0;
  const seconds = started ? status.currentTime : status.duration;

  const toggle = async () => {
    if (status.playing) {
      player.pause();
      return;
    }
    // Plays through the speaker, and with the ringer off. Recording changes both.
    await setAudioModeAsync({ allowsRecording: false, playsInSilentMode: true });
    if (status.duration > 0 && status.currentTime >= status.duration - 0.05) await player.seekTo(0);
    player.play();
  };

  return (
    <PressScale
      accessibilityLabel={status.playing ? 'Pause the recording' : 'Play the recording'}
      onPress={toggle}
      style={styles.button}>
      <SymbolView
        name={
          status.playing
            ? { ios: 'pause.fill', android: 'pause', web: 'pause' }
            : { ios: 'play.fill', android: 'play_arrow', web: 'play_arrow' }
        }
        size={22}
        tintColor={colors.white}
      />
      <AppText variant="strong" style={styles.time}>
        {Number.isFinite(seconds) && seconds > 0 ? clock(seconds) : 'Play'}
      </AppText>
    </PressScale>
  );
}

const styles = StyleSheet.create({
  button: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: spacing.sm,
    minHeight: 48,
    paddingHorizontal: spacing.md,
    borderRadius: radius.full,
    backgroundColor: colors.recess,
    borderWidth: 1,
    borderColor: colors.hairline,
  },
  time: { fontVariant: ['tabular-nums'] },
});
