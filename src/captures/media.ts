import { IOSOutputFormat, AudioQuality, type RecordingOptions } from 'expo-audio';
import { Directory, File, Paths } from 'expo-file-system';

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

const PICTURES = 'Pictures';
const extensions: Record<string, string> = {
  'image/png': 'png',
  'image/gif': 'gif',
  'image/webp': 'webp',
  'image/heic': 'heic',
  'image/heif': 'heif',
};

/** Keeps a copy, because the app that shared the picture can take its own away. */
export async function savePicture(uri: string, mimeType: string | null, now = Date.now()) {
  const folder = new Directory(Paths.document, PICTURES);
  folder.create({ intermediates: true, idempotent: true });
  const name = `picture-${now}-${Math.random().toString(36).slice(2, 8)}`;
  const copy = new File(folder, `${name}.${extensions[mimeType ?? ''] ?? 'jpg'}`);
  // Android gives "file:/path". The file library expects three slashes.
  await new File(uri.replace(/^file:\/(?!\/)/, 'file:///')).copy(copy);
  return toMediaUri(copy.uri);
}

export function deleteMedia(mediaUri: string | null) {
  if (!mediaUri) return;
  const file = new File(toFileUri(mediaUri));
  if (file.exists) file.delete();
}

/** Every recording and picture, including any the database has lost track of. */
export function deleteAllMedia(mediaUris: readonly (string | null)[]) {
  mediaUris.forEach(deleteMedia);
  const folders = new Set(mediaUris.map((uri) => uri?.split('/').slice(0, -1).join('/')));
  for (const name of [...folders, PICTURES, 'Audio']) {
    if (!name) continue;
    const folder = new Directory(Paths.document, name);
    if (!folder.exists) continue;
    for (const item of folder.list()) {
      if (item instanceof File && /^(capture|picture)-/.test(item.name)) item.delete();
    }
  }
}
