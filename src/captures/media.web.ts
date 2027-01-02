import { RecordingPresets, type RecordingOptions } from 'expo-audio';

/** The browser preview only. It keeps a recording until the page is reloaded. */
export const recordingOptions = (): RecordingOptions => ({
  ...RecordingPresets.HIGH_QUALITY,
  isMeteringEnabled: true,
});
export const toMediaUri = (fileUri: string) => fileUri;
export const toFileUri = (mediaUri: string) => mediaUri;
export const hasAudio = (_mediaUri: string) => true;
export const deleteMedia = (_mediaUri: string | null) => {};
export const savePicture = async (uri: string, _mimeType: string | null) => uri;
export const deleteAllMedia = (_mediaUris: readonly (string | null)[]) => {};
