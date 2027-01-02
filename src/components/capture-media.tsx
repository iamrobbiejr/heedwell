import { Image } from 'expo-image';
import { StyleSheet } from 'react-native';

import { toFileUri } from '@/captures/media';
import type { Capture } from '@/captures/store';
import { PlayButton } from '@/components/play-button';
import { colors, radius } from '@/theme';

/** The recording or picture that belongs to a capture, if it has one. */
export function CaptureMedia({ type, mediaUri }: Pick<Capture, 'type' | 'mediaUri'>) {
  if (!mediaUri) return null;
  return type === 'image' ? (
    <Picture uri={toFileUri(mediaUri)} />
  ) : (
    <PlayButton mediaUri={mediaUri} />
  );
}

/** Shows the whole picture, because a screenshot often has its point at the edge. */
export function Picture({ uri }: { uri: string }) {
  return (
    <Image
      source={{ uri }}
      accessibilityLabel="Saved picture"
      contentFit="contain"
      style={styles.picture}
    />
  );
}

const styles = StyleSheet.create({
  picture: {
    width: '100%',
    height: 240,
    borderRadius: radius.md,
    backgroundColor: colors.recess,
  },
});
