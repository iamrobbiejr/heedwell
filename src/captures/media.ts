import { IOSOutputFormat, AudioQuality, type RecordingOptions } from 'expo-audio';
import { File, Paths } from 'expo-file-system';

/**
 * One 16 kHz mono file serves for playback and for transcription. Speech
 * recognisers expect that rate, and it keeps a minute of audio under 500 KB.
 */
export function recordingOptions(now = Date.now()): RecordingOptions {
  return {
    directory: 'document',
    fileName: `capture-${now}`,
    extension: '.m4a',
    sampleRate: 16000,
    numberOfChannels: 1,
    bitRate: 64000,
    isMeteringEnabled: true,
    android: { outputFormat: 'mpeg4', audioEncoder: 'aac' },
    ios: {
      outputFormat: IOSOutputFormat.MPEG4AAC,
      audioQuality: AudioQuality.HIGH,
      linearPCMBitDepth: 16,
      linearPCMIsBigEndian: false,
      linearPCMIsFloat: false,
    },
    web: { mimeType: 'audio/webm', bitsPerSecond: 64000 },
  };
}

const folder = () => `${Paths.document.uri.replace(/\/+$/, '')}/`;

/** What to save: the path without the app's own folder, which iOS can move. */
export function toMediaUri(fileUri: string) {
  const index = fileUri.indexOf(folder());
  if (index === -1) throw new Error('The recording is outside the app’s document folder');
  return fileUri.slice(index + folder().length);
}

export const toFileUri = (mediaUri: string) => folder() + mediaUri;

export function hasAudio(mediaUri: string) {
  const file = new File(toFileUri(mediaUri));
  return file.exists && (file.size ?? 0) > 0;
}

export function deleteAudio(mediaUri: string | null) {
  if (!mediaUri) return;
  const file = new File(toFileUri(mediaUri));
  if (file.exists) file.delete();
}
